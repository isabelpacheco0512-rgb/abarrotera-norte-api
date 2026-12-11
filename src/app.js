import express from "express";
import cors from "cors";
import "dotenv/config";
import { probarConexion } from "./db/pool.js";
import { rutaNoEncontrada, manejadorErrores } from "./middlewares/errores.js";
import { verificarToken } from "./middlewares/auth.js";
import ejemploRoutes from "./routes/ejemplo.routes.js";
import authRoutes from "./routes/auth.routes.js";

// Rutas del catálogo
import categoriasRoutes from "./routes/categorias.routes.js";
import productosRoutes from "./routes/productos.routes.js";

// Rutas de pedidos
import pedidosRoutes from "./routes/pedidos.js";

const app = express();

// Middlewares generales
app.use(cors());
app.use(express.json());
app.use(express.static("public"));

// Información de la API
app.get("/api/v1", (req, res) => {
  res.json({
    mensaje: "API de Abarrotera del Norte funcionando",
    version: "1.0.0"
  });
});

// Ruta protegida de prueba
app.get("/api/v1/prueba-token", verificarToken, (req, res) => {
  res.json({
    mensaje: "¡Pasaste! Tu token es válido",
    usuario: req.usuario
  });
});

// Rutas del servicio
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/ejemplo", ejemploRoutes);

// Rutas de categorías y productos
app.use("/api/v1/categorias", categoriasRoutes);
app.use("/api/v1/productos", productosRoutes);

// Rutas de pedidos
app.use("/api/v1/pedidos", pedidosRoutes);

// Manejo de errores
app.use(rutaNoEncontrada);
app.use(manejadorErrores);

// Encender el servidor
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
  probarConexion();
});