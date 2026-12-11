import pool from "../db/pool.js";

// GET - Consultar todas las categorías
export async function listar(req, res, next) {
  try {
    const { rows } = await pool.query(
      "SELECT * FROM categorias ORDER BY id"
    );

    res.status(200).json(rows);
  } catch (error) {
    next(error);
  }
}

// POST - Crear una categoría
export async function crear(req, res, next) {
  try {
    const { nombre, descripcion } = req.body ?? {};

    if (typeof nombre !== "string" || !nombre.trim()) {
      return res.status(400).json({
        error: "El nombre es obligatorio"
      });
    }

    const { rows } = await pool.query(
      `INSERT INTO categorias (nombre, descripcion)
       VALUES ($1, $2)
       RETURNING *`,
      [nombre.trim(), descripcion ?? null]
    );

    res.status(201).json(rows[0]);
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        error: "La categoría ya existe"
      });
    }

    next(error);
  }
}

// PUT - Actualizar una categoría
export async function actualizar(req, res, next) {
  try {
    const id = Number(req.params.id);
    const { nombre, descripcion } = req.body ?? {};

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        error: "ID inválido"
      });
    }

    if (typeof nombre !== "string" || !nombre.trim()) {
      return res.status(400).json({
        error: "El nombre es obligatorio"
      });
    }

    const { rows } = await pool.query(
      `UPDATE categorias
       SET nombre = $1, descripcion = $2
       WHERE id = $3
       RETURNING *`,
      [nombre.trim(), descripcion ?? null, id]
    );

    if (rows.length === 0) {
      return res.status(404).json({
        error: "Categoría no encontrada"
      });
    }

    res.status(200).json(rows[0]);
  } catch (error) {
    if (error.code === "23505") {
      return res.status(409).json({
        error: "El nombre de la categoría ya existe"
      });
    }

    next(error);
  }
}

// DELETE - Eliminar una categoría
export async function eliminar(req, res, next) {
  try {
    const id = Number(req.params.id);

    if (!Number.isInteger(id) || id <= 0) {
      return res.status(400).json({
        error: "ID inválido"
      });
    }

    const { rowCount } = await pool.query(
      "DELETE FROM categorias WHERE id = $1",
      [id]
    );

    if (rowCount === 0) {
      return res.status(404).json({
        error: "Categoría no encontrada"
      });
    }

    res.status(204).send();
  } catch (error) {
    if (error.code === "23503") {
      return res.status(409).json({
        error: "No se puede eliminar una categoría con productos asociados"
      });
    }

    next(error);
  }
}