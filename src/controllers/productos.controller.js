import pool from "../db/pool.js";

// GET - Consultar productos y filtrar por categoría
export async function listar(req, res, next) {
  try {
    const { categoria } = req.query;

    let consulta = "SELECT * FROM productos";
    const valores = [];

    if (categoria !== undefined) {
      const id = Number(categoria);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          error: "Categoría inválida"
        });
      }

      consulta += " WHERE categoria_id = $1";
      valores.push(id);
    }

    consulta += " ORDER BY id";

    const { rows } = await pool.query(consulta, valores);

    res.status(200).json(rows);
  } catch (error) {
    next(error);
  }
}

// GET - Consultar un producto por ID
export async function obtener(req, res, next) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        error: "ID inválido"
      });
    }

    const { rows } = await pool.query(
      "SELECT * FROM productos WHERE id = $1",
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        error: "Producto no encontrado"
      });
    }

    res.status(200).json(rows[0]);
  } catch (error) {
    next(error);
  }
}

// POST - Crear un producto
export async function crear(req, res, next) {
  try {
    const {
      nombre,
      descripcion,
      precio,
      stock = 0,
      categoria_id
    } = req.body ?? {};

    if (
      typeof nombre !== "string" ||
      !nombre.trim() ||
      typeof precio !== "number" ||
      !Number.isFinite(precio) ||
      precio < 0 ||
      !Number.isInteger(stock) ||
      stock < 0 ||
      !Number.isInteger(categoria_id) ||
      categoria_id <= 0
    ) {
      return res.status(400).json({
        error: "Datos del producto inválidos"
      });
    }

    const { rows } = await pool.query(
      `INSERT INTO productos
       (nombre, descripcion, precio, stock, categoria_id)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [nombre.trim(), descripcion ?? null,
       precio, stock, categoria_id]
    );

    res.status(201).json(rows[0]);
  } catch (error) {
    if (error.code === "23503") {
      return res.status(400).json({
        error: "La categoría no existe"
      });
    }

    next(error);
  }
}

// PUT - Actualizar un producto
export async function actualizar(req, res, next) {
  try {
    const id = Number(req.params.id);

    const {
      nombre,
      descripcion,
      precio,
      stock,
      categoria_id
    } = req.body ?? {};

    if (
      !Number.isInteger(id) ||
      id <= 0 ||
      typeof nombre !== "string" ||
      !nombre.trim() ||
      typeof precio !== "number" ||
      !Number.isFinite(precio) ||
      precio < 0 ||
      !Number.isInteger(stock) ||
      stock < 0 ||
      !Number.isInteger(categoria_id) ||
      categoria_id <= 0
    ) {
      return res.status(400).json({
        error: "Datos del producto inválidos"
      });
    }

    const { rows } = await pool.query(
      `UPDATE productos
       SET nombre = $1,
           descripcion = $2,
           precio = $3,
           stock = $4,
           categoria_id = $5
       WHERE id = $6
       RETURNING *`,
      [nombre.trim(), descripcion ?? null,
       precio, stock, categoria_id, id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        error: "Producto no encontrado"
      });
    }

    res.status(200).json(rows[0]);
  } catch (error) {
    if (error.code === "23503") {
      return res.status(400).json({
        error: "La categoría no existe"
      });
    }

    next(error);
  }
}

// DELETE - Eliminar un producto
export async function eliminar(req, res, next) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        error: "ID inválido"
      });
    }

    const { rowCount } = await pool.query(
      "DELETE FROM productos WHERE id = $1",
      [id]
    );

    if (rowCount === 0) {
      return res.status(404).json({
        error: "Producto no encontrado"
      });
    }

    res.status(204).send();
  } catch (error) {
    if (error.code === "23503") {
      return res.status(409).json({
        error: "El producto está asociado a un pedido"
      });
    }

    next(error);
  }
}