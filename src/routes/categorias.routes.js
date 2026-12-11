import { Router } from "express";
import { verificarToken } from "../middlewares/auth.js";
import {
  listar,
  crear,
  actualizar,
  eliminar
} from "../controllers/categorias.controller.js";

const router = Router();

// Ruta pública
router.get("/", listar);

// Rutas protegidas con JWT
router.post("/", verificarToken, crear);
router.put("/:id", verificarToken, actualizar);
router.delete("/:id", verificarToken, eliminar);

export default router;