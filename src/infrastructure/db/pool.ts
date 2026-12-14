import { Pool } from "pg";

declare global {
  // eslint-disable-next-line no-var
  var __rifaPgPool: Pool | undefined;
}

function createPool(): Pool {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error(
      "DATABASE_URL no está configurada. Agrega tu cadena de conexión de Neon en el archivo .env"
    );
  }

  const isLocal =
    connectionString.includes("localhost") || connectionString.includes("127.0.0.1");

  return new Pool({
    connectionString,
    ssl: isLocal ? false : { rejectUnauthorized: false },
    max: 5,
    idleTimeoutMillis: 15000,
    connectionTimeoutMillis: 10000,
  });
}

export function getDbPool(): Pool {
  if (!global.__rifaPgPool) {
    global.__rifaPgPool = createPool();
  }
  return global.__rifaPgPool;
}
