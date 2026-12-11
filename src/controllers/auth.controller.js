import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../db/pool.js";

// POST /api/v1/auth/login → revisa correo y contraseña y entrega un token
export async function login(req, res) {
  const { correo, password } = req.body ?? {};

  // 1. ¿Mandó correo y contraseña?
  if (!correo || !password) {
    return res.status(400).json({ error: "El correo y la contraseña son obligatorios" });
  }

  // 2. Buscar al usuario en la base de datos
  const { rows } = await pool.query(
    "SELECT id, nombre, correo, password FROM usuarios WHERE correo = $1",
    [correo]
  );
  const usuario = rows[0];

  // 3. Revisar que exista y que la contraseña coincida
  const passwordCorrecta = usuario && await bcrypt.compare(password, usuario.password);
  if (!passwordCorrecta) {
    return res.status(401).json({ error: "Correo o contraseña incorrectos" });
  }

  // 4. Crear el token (el "gafete"), válido por 8 horas
  const token = jwt.sign(
    { id: usuario.id, nombre: usuario.nombre, correo: usuario.correo },
    process.env.JWT_SECRET,
    { expiresIn: "8h" }
  );

  // 5. Responder con el token y los datos del usuario (sin la contraseña)
  res.json({
    mensaje: "Inicio de sesión correcto",
    token,
    usuario: { id: usuario.id, nombre: usuario.nombre, correo: usuario.correo }
  });
}