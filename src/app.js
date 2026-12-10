import express from "express";
import cors from "cors";
import "dotenv/config";
import pedidosRoutes from "./routes/pedidos.js";
import { probarConexion } from "./db/pool.js";
import { rutaNoEncontrada, manejadorErrores } from "./middlewares/errores.js";
import { verificarToken } from "./middlewares/auth.js";
import ejemploRoutes from "./routes/ejemplo.routes.js";

const app = express();

// Middlewares generales
app.use(cors());          // Permite que otras aplicaciones consuman la API
app.use(express.json());  // Permite leer el JSON que llega en las peticiones
app.use(express.static("public")); // Muestra la página de inicio

// Información de la API
app.get("/api/v1", (req, res) => {
  res.json({
    mensaje: "API de Abarrotera del Norte funcionando",
    version: "1.0.0"
  });
});

// Rutas de pedidos (Maren)
app.use("/api/v1/pedidos", pedidosRoutes);

// Ruta protegida de prueba (solo entra quien tenga token)
app.get("/api/v1/prueba-token", verificarToken, (req, res) => {
  res.json({ mensaje: "¡Pasaste! Tu token es válido", usuario: req.usuario });
});

// Rutas del servicio
app.use("/api/v1/ejemplo", ejemploRoutes);

// Manejo de errores (siempre al final, después de todas las rutas)
app.use(rutaNoEncontrada);
app.use(manejadorErrores);

// Encender el servidor
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
  probarConexion();
});