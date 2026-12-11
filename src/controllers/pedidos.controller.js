import pool from "../db/pool.js";

// Controlador de pedidos: aquí vive la lógica de cada acción.

// ---------- Ayudantes ----------

// Revisa que lo que mandó el cliente tenga la forma correcta
function validarProductos(productos) {
  if (!Array.isArray(productos) || productos.length === 0) {
    return "Manda una lista 'productos' con al menos un producto";
  }
  for (const item of productos) {
    if (!Number.isInteger(item?.producto_id) || item.producto_id <= 0) {
      return "Cada producto necesita un producto_id válido";
    }
    if (!Number.isInteger(item?.cantidad) || item.cantidad <= 0) {
      return "Cada producto necesita una cantidad mayor a 0";
    }
  }
  return null; // Todo bien
}

// Junta productos repetidos: si piden el 3 dos veces, suma las cantidades
function agruparCantidades(productos) {
  const cantidades = new Map();
  for (const { producto_id, cantidad } of productos) {
    cantidades.set(producto_id, (cantidades.get(producto_id) || 0) + cantidad);
  }
  return cantidades;
}

// Lee el id de la ruta (/pedidos/:id) y revisa que sea un número válido
function leerId(req) {
  const id = Number(req.params.id);
  return Number.isInteger(id) && id > 0 ? id : null;
}

// ---------- POST /api/v1/pedidos ----------
// Crea un pedido: revisa stock, guarda el pedido y su detalle,
// y descuenta el inventario. Todo dentro de una transacción.
export async function crearPedido(req, res) {
  const { productos } = req.body ?? {};

  const error = validarProductos(productos);
  if (error) {
    return res.status(400).json({ error });
  }

  const cantidades = agruparCantidades(productos);
  const ids = [...cantidades.keys()];

  const cliente = await pool.connect();
  try {
    await cliente.query("BEGIN"); // Empieza la transacción

    // 1. Busca los productos y los "aparta" (FOR UPDATE) para que
    //    nadie más los compre al mismo tiempo mientras revisamos
    const { rows: encontrados } = await cliente.query(
      "SELECT id, nombre, precio, stock FROM productos WHERE id = ANY($1) FOR UPDATE",
      [ids]
    );

    // 2. ¿Existen todos los productos?
    if (encontrados.length !== ids.length) {
      await cliente.query("ROLLBACK");
      const noExisten = ids.filter(id => !encontrados.some(p => p.id === id));
      return res.status(404).json({ error: "Producto no encontrado", productos: noExisten });
    }

    // 3. ¿Alcanza el stock de cada uno? Si no, 409 Conflict
    const sinStock = encontrados.filter(p => p.stock < cantidades.get(p.id));
    if (sinStock.length > 0) {
      await cliente.query("ROLLBACK");
      return res.status(409).json({
        error: "No hay existencias suficientes",
        productos: sinStock.map(p => ({
          producto_id: p.id,
          nombre: p.nombre,
          disponibles: p.stock,
          solicitados: cantidades.get(p.id)
        }))
      });
    }

    // 4. Calcula el total del pedido
    const total = encontrados.reduce(
      (suma, p) => suma + Number(p.precio) * cantidades.get(p.id),
      0
    );

    // 5. Guarda el pedido (el usuario viene del token)
    const { rows: [pedido] } = await cliente.query(
      `INSERT INTO pedidos (usuario_id, total)
       VALUES ($1, $2)
       RETURNING id, usuario_id, fecha, estado, total`,
      [req.usuario.id, total.toFixed(2)]
    );

    // 6. Guarda cada producto del pedido y descuenta su stock
    for (const p of encontrados) {
      const cantidad = cantidades.get(p.id);
      await cliente.query(
        `INSERT INTO detalle_pedido (pedido_id, producto_id, cantidad, precio_unitario)
         VALUES ($1, $2, $3, $4)`,
        [pedido.id, p.id, cantidad, p.precio]
      );
      await cliente.query(
        "UPDATE productos SET stock = stock - $1 WHERE id = $2",
        [cantidad, p.id]
      );
    }

    await cliente.query("COMMIT"); // ✅ Se guarda todo junto
    res.status(201).json({ mensaje: "Pedido creado", pedido });
  } catch (err) {
    await cliente.query("ROLLBACK"); // ❌ Si algo falla, no se guarda nada
    throw err; // Lo atrapa el manejador de errores de Ana
  } finally {
    cliente.release(); // Regresa la conexión
  }
}

// ---------- GET /api/v1/pedidos/:id ----------
// Muestra un pedido con la lista de sus productos
export async function obtenerPedido(req, res) {
  const id = leerId(req);
  if (!id) {
    return res.status(400).json({ error: "El id del pedido debe ser un número entero positivo" });
  }

  // 1. Busca el pedido
  const { rows: [pedido] } = await pool.query(
    "SELECT id, usuario_id, fecha, estado, total FROM pedidos WHERE id = $1",
    [id]
  );
  if (!pedido) {
    return res.status(404).json({ error: "Pedido no encontrado" });
  }

  // 2. Busca sus productos (con el nombre de cada uno y su subtotal)
  const { rows: productos } = await pool.query(
    `SELECT d.producto_id, p.nombre, d.cantidad, d.precio_unitario,
            d.cantidad * d.precio_unitario AS subtotal
     FROM detalle_pedido d
     JOIN productos p ON p.id = d.producto_id
     WHERE d.pedido_id = $1
     ORDER BY d.id`,
    [id]
  );

  res.json({ ...pedido, productos });
}

// ---------- PUT /api/v1/pedidos/:id ----------
// Cambia los productos de un pedido que todavía no se despacha.
// Ajusta el inventario con la diferencia: si piden más, se descuenta;
// si piden menos, lo que sobra regresa al inventario.
export async function modificarPedido(req, res) {
  const id = leerId(req);
  if (!id) {
    return res.status(400).json({ error: "El id del pedido debe ser un número entero positivo" });
  }

  const { productos } = req.body ?? {};
  const error = validarProductos(productos);
  if (error) {
    return res.status(400).json({ error });
  }

  const nuevas = agruparCantidades(productos);

  const cliente = await pool.connect();
  try {
    await cliente.query("BEGIN");

    // 1. Busca el pedido y lo aparta
    const { rows: [pedido] } = await cliente.query(
      "SELECT id, estado FROM pedidos WHERE id = $1 FOR UPDATE",
      [id]
    );
    if (!pedido) {
      await cliente.query("ROLLBACK");
      return res.status(404).json({ error: "Pedido no encontrado" });
    }

    // 2. Solo se modifica si todavía no sale del almacén
    if (pedido.estado !== "pendiente") {
      await cliente.query("ROLLBACK");
      return res.status(409).json({ error: `No se puede modificar un pedido ${pedido.estado}` });
    }

    // 3. Lo que tenía el pedido antes del cambio
    const { rows: detalleAnterior } = await cliente.query(
      "SELECT producto_id, cantidad FROM detalle_pedido WHERE pedido_id = $1",
      [id]
    );
    const anteriores = agruparCantidades(detalleAnterior);

    // 4. Aparta todos los productos involucrados (los de antes y los nuevos)
    const ids = [...new Set([...anteriores.keys(), ...nuevas.keys()])];
    const { rows: encontrados } = await cliente.query(
      "SELECT id, nombre, precio, stock FROM productos WHERE id = ANY($1) FOR UPDATE",
      [ids]
    );

    const noExisten = [...nuevas.keys()].filter(pid => !encontrados.some(p => p.id === pid));
    if (noExisten.length > 0) {
      await cliente.query("ROLLBACK");
      return res.status(404).json({ error: "Producto no encontrado", productos: noExisten });
    }

    // 5. ¿Alcanza el stock para lo que se agrega?
    //    (lo que ya tenía apartado el pedido cuenta como suyo)
    const diferencia = p => (nuevas.get(p.id) || 0) - (anteriores.get(p.id) || 0);

    const sinStock = encontrados.filter(p => diferencia(p) > p.stock);
    if (sinStock.length > 0) {
      await cliente.query("ROLLBACK");
      return res.status(409).json({
        error: "No hay existencias suficientes",
        productos: sinStock.map(p => ({
          producto_id: p.id,
          nombre: p.nombre,
          disponibles: p.stock + (anteriores.get(p.id) || 0),
          solicitados: nuevas.get(p.id)
        }))
      });
    }

    // 6. Ajusta el inventario: resta lo que se agregó y regresa lo que se quitó
    for (const p of encontrados) {
      if (diferencia(p) !== 0) {
        await cliente.query(
          "UPDATE productos SET stock = stock - $1 WHERE id = $2",
          [diferencia(p), p.id]
        );
      }
    }

    // 7. Cambia el detalle viejo por el nuevo y calcula el total
    await cliente.query("DELETE FROM detalle_pedido WHERE pedido_id = $1", [id]);

    let total = 0;
    for (const p of encontrados) {
      const cantidad = nuevas.get(p.id);
      if (!cantidad) continue; // Este producto ya no está en el pedido
      total += Number(p.precio) * cantidad;
      await cliente.query(
        `INSERT INTO detalle_pedido (pedido_id, producto_id, cantidad, precio_unitario)
         VALUES ($1, $2, $3, $4)`,
        [id, p.id, cantidad, p.precio]
      );
    }

    // 8. Guarda el nuevo total
    const { rows: [actualizado] } = await cliente.query(
      `UPDATE pedidos SET total = $1 WHERE id = $2
       RETURNING id, usuario_id, fecha, estado, total`,
      [total.toFixed(2), id]
    );

    await cliente.query("COMMIT");
    res.json({ mensaje: "Pedido modificado", pedido: actualizado });
  } catch (err) {
    await cliente.query("ROLLBACK");
    throw err;
  } finally {
    cliente.release();
  }
}

// ---------- DELETE /api/v1/pedidos/:id ----------
// Cancela un pedido y regresa sus productos al inventario.
// No se borra de la base: se marca como "cancelado" para guardar el historial.
export async function cancelarPedido(req, res) {
  const id = leerId(req);
  if (!id) {
    return res.status(400).json({ error: "El id del pedido debe ser un número entero positivo" });
  }

  const cliente = await pool.connect();
  try {
    await cliente.query("BEGIN");

    // 1. Busca el pedido y lo aparta
    const { rows: [pedido] } = await cliente.query(
      "SELECT id, estado FROM pedidos WHERE id = $1 FOR UPDATE",
      [id]
    );
    if (!pedido) {
      await cliente.query("ROLLBACK");
      return res.status(404).json({ error: "Pedido no encontrado" });
    }

    // 2. Solo se cancela un pedido pendiente
    if (pedido.estado !== "pendiente") {
      await cliente.query("ROLLBACK");
      return res.status(409).json({ error: `No se puede cancelar un pedido ${pedido.estado}` });
    }

    // 3. Regresa al inventario cada producto del pedido
    const { rows: detalle } = await cliente.query(
      "SELECT producto_id, cantidad FROM detalle_pedido WHERE pedido_id = $1",
      [id]
    );
    for (const { producto_id, cantidad } of detalle) {
      await cliente.query(
        "UPDATE productos SET stock = stock + $1 WHERE id = $2",
        [cantidad, producto_id]
      );
    }

    // 4. Marca el pedido como cancelado
    const { rows: [cancelado] } = await cliente.query(
      `UPDATE pedidos SET estado = 'cancelado' WHERE id = $1
       RETURNING id, usuario_id, fecha, estado, total`,
      [id]
    );

    await cliente.query("COMMIT");
    res.json({
      mensaje: "Pedido cancelado y existencias regresadas al inventario",
      pedido: cancelado,
      productos_regresados: detalle
    });
  } catch (err) {
    await cliente.query("ROLLBACK");
    throw err;
  } finally {
    cliente.release();
  }
}