import express from "express";
import cors from "cors";
import "dotenv/config";
import { probarConexion } from "./db/pool.js";

const app = express();

// Middlewares generales
app.use(cors());          // Permite que otras aplicaciones consuman la API
app.use(express.json());  // Permite leer el JSON que llega en las peticiones

// Ruta de prueba
app.get("/", (req, res) => {
  res.json({
    mensaje: "API de Abarrotera del Norte funcionando",
    version: "1.0.0"
  });
});

// Encender el servidor
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
  console.log(`Servidor corriendo en http://localhost:${PORT}`);
  probarConexion();
});