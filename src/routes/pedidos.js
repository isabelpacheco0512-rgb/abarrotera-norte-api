import { Router } from "express";
import { verificarToken } from "../middlewares/auth.js";
import {
  crearPedido,
  obtenerPedido,
  modificarPedido,
  cancelarPedido
} from "../controllers/pedidos.controller.js";

const router = Router();

// Todas las rutas de pedidos piden token (solo entra quien inició sesión)
router.use(verificarToken);

router.post("/", crearPedido);          // POST   /api/v1/pedidos
router.get("/:id", obtenerPedido);      // GET    /api/v1/pedidos/:id
router.put("/:id", modificarPedido);    // PUT    /api/v1/pedidos/:id
router.delete("/:id", cancelarPedido);  // DELETE /api/v1/pedidos/:id

export default router;