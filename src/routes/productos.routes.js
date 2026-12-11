import { Router } from "express";
import { verificarToken } from "../middlewares/auth.js";
import {
  listar,
  obtener,
  crear,
  actualizar,
  eliminar
} from "../controllers/productos.controller.js";

const router = Router();

// Rutas públicas
router.get("/", listar);
router.get("/:id", obtener);

// Rutas protegidas con JWT
router.post("/", verificarToken, crear);
router.put("/:id", verificarToken, actualizar);
router.delete("/:id", verificarToken, eliminar);

export default router;