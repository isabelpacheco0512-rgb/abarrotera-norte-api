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

// ---------- Las demás acciones (siguientes pasos) ----------

export async function obtenerPedido(req, res) {
  res.status(501).json({ mensaje: `Consultar pedido ${req.params.id}: en construcción` });
}

export async function modificarPedido(req, res) {
  res.status(501).json({ mensaje: `Modificar pedido ${req.params.id}: en construcción` });
}

export async function cancelarPedido(req, res) {
  res.status(501).json({ mensaje: `Cancelar pedido ${req.params.id}: en construcción` });
}