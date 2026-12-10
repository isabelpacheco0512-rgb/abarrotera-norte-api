import pg from "pg";
import "dotenv/config";

const { Pool } = pg;

// Conexión a PostgreSQL usando la dirección del archivo .env
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL?.includes("localhost")
    ? false
    : { rejectUnauthorized: false } // Las bases en la nube (Neon o Render) piden conexión segura
});

pool.on("error", (err) => {
  console.error("Error inesperado en la base de datos:", err.message);
});

// Revisa si la base de datos responde
export async function probarConexion() {
  if (!process.env.DATABASE_URL) {
    console.log("⚠️  Falta DATABASE_URL en el .env (pendiente de Raymundo)");
    return;
  }
  try {
    await pool.query("SELECT NOW()");
    console.log("✅ Conectado a PostgreSQL");
  } catch (error) {
    console.log("❌ No se pudo conectar a PostgreSQL:", error.message);
  }
}

export default pool;