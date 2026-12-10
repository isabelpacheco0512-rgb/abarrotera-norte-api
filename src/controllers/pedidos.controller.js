// Controlador de pedidos: aquí vive la lógica de cada acción.
// Por ahora solo responden "pendiente"; en los siguientes pasos
// les agregamos la base de datos.

export async function crearPedido(req, res) {
  res.status(501).json({ mensaje: "Crear pedido: en construcción" });
}

export async function obtenerPedido(req, res) {
  res.status(501).json({ mensaje: `Consultar pedido ${req.params.id}: en construcción` });
}

export async function modificarPedido(req, res) {
  res.status(501).json({ mensaje: `Modificar pedido ${req.params.id}: en construcción` });
}

export async function cancelarPedido(req, res) {
  res.status(501).json({ mensaje: `Cancelar pedido ${req.params.id}: en construcción` });
}