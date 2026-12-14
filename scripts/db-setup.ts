import "dotenv/config";
import { getDbPool } from "../src/infrastructure/db/pool";
import { SCHEMA_SQL } from "../src/infrastructure/db/schema";
import { ScryptPasswordHasher } from "../src/infrastructure/security/ScryptPasswordHasher";

async function main() {
  const isFresh = process.argv.includes("--fresh");
  const pool = getDbPool();
  const hasher = new ScryptPasswordHasher();

  console.log("🔌 Conectando a PostgreSQL (Neon)...");
  const client = await pool.connect();

  try {
    if (isFresh) {
      console.log("🧹 Modo --fresh detectado: vaciando esquema público completo...");
      await client.query(`DROP SCHEMA public CASCADE; CREATE SCHEMA public;`);
      console.log("✅ Base de datos vaciada correctamente.");
    }

    console.log("📐 Creando tablas e índices...");
    await client.query(SCHEMA_SQL);
    console.log("✅ Tablas listas.");

    const adminEmail = (process.env.ADMIN_EMAIL || "admin@rifasolidaria.com").trim().toLowerCase();
    const adminName = (process.env.ADMIN_NAME || "Administrador").trim();
    const adminPassword = process.env.ADMIN_PASSWORD || "Admin1234!";

    const existing = await client.query(`SELECT id, email FROM users WHERE LOWER(email) = LOWER($1)`, [
      adminEmail,
    ]);

    if (existing.rows.length === 0) {
      const passwordHash = await hasher.hash(adminPassword);
      await client.query(
        `INSERT INTO users (name, email, password_hash, role, is_active)
         VALUES ($1, $2, $3, 'ADMIN', TRUE)`,
        [adminName, adminEmail, passwordHash]
      );
      console.log(`👑 Usuario ADMIN creado: ${adminEmail}`);
    } else {
      console.log(`👑 Usuario ADMIN ya existe: ${adminEmail}`);
    }

    console.log("🎉 Configuración de base de datos completada.");
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error("❌ Error configurando la base de datos:", err);
  process.exit(1);
});
