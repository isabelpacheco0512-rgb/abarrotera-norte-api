import jwt from "jsonwebtoken";

// Revisa que la petición traiga un token válido antes de dejarla pasar
export function verificarToken(req, res, next) {
  const encabezado = req.headers.authorization;

  // 1. ¿Trae token?
  if (!encabezado || !encabezado.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Falta el token de acceso" });
  }

  // 2. Separa la palabra "Bearer" del token
  const token = encabezado.split(" ")[1];

  // 3. ¿El token es válido?
  try {
    const datos = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = datos; // Guarda los datos del usuario para usarlos después
    next();              // ✅ Lo deja pasar
  } catch (error) {
    return res.status(401).json({ error: "Token no válido o expirado" });
  }
}