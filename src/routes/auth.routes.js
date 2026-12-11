import { Router } from "express";
import { login } from "../controllers/auth.controller.js";

const router = Router();

// Pública: cualquiera puede intentar iniciar sesión
router.post("/login", login);

export default router;