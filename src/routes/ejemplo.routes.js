import { Router } from "express";
import { verificarToken } from "../middlewares/auth.js";
import { listar, obtener, crear } from "../controllers/ejemplo.controller.js";

const router = Router();

// Rutas públicas (cualquiera puede consultar)
router.get("/", listar);
router.get("/:id", obtener);

// Rutas protegidas (solo con token: crear, modificar, borrar)
router.post("/", verificarToken, crear);

export default router;