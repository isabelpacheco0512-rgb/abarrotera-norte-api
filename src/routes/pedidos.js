import { Router } from "express";
import {
  crearPedido,
  obtenerPedido,
  modificarPedido,
  cancelarPedido
} from "../controllers/pedidos.controller.js";

const router = Router();

router.post("/", crearPedido);          // POST   /api/v1/pedidos
router.get("/:id", obtenerPedido);      // GET    /api/v1/pedidos/:id
router.put("/:id", modificarPedido);    // PUT    /api/v1/pedidos/:id
router.delete("/:id", cancelarPedido);  // DELETE /api/v1/pedidos/:id

export default router;