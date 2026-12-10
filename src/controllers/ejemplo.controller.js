// 🧩 MOLDE DE CONTROLADOR para Jorge y Maren
// Copien este archivo, cámbienle el nombre (ej. categorias.controller.js)
// y reemplacen el arreglo por consultas a la base de datos con pool.query

// Datos de prueba (después se cambian por la base de datos)
const ejemplos = [
  { id: 1, nombre: "Ejemplo 1" },
  { id: 2, nombre: "Ejemplo 2" }
];

// GET → Listar todos
export async function listar(req, res) {
  // Con base de datos sería:
  // const { rows } = await pool.query("SELECT * FROM categorias");
  // res.json(rows);
  res.json(ejemplos);
}

// GET → Buscar uno por id
export async function obtener(req, res) {
  const id = Number(req.params.id);
  const ejemplo = ejemplos.find(e => e.id === id);

  if (!ejemplo) {
    return res.status(404).json({ error: "Ejemplo no encontrado" });
  }
  res.json(ejemplo);
}

// POST → Crear uno nuevo (ruta protegida con token)
export async function crear(req, res) {
  const { nombre } = req.body ?? {};

  if (!nombre) {
    return res.status(400).json({ error: "El campo nombre es obligatorio" });
  }

  const nuevo = { id: ejemplos.length + 1, nombre };
  ejemplos.push(nuevo);
  res.status(201).json(nuevo);
}