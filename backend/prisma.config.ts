import "dotenv/config";
import { defineConfig } from "prisma/config";

// Las credenciales del backend permanecen en DB_*; DATABASE_URL es opcional.
// Si se proveen ambos esquemas, deben apuntar a la misma base.
const database = process.env.DB_NAME || process.env.DATABASE_NAME || "travelia_bd";
const configured = process.env.DATABASE_URL;
if (configured && new URL(configured).pathname.slice(1) !== database) {
  throw new Error("DATABASE_URL y DB_NAME apuntan a bases diferentes.");
}
const url = configured || `mysql://${encodeURIComponent(process.env.DB_USER || "root")}:${encodeURIComponent(process.env.DB_PASSWORD || "")}@${process.env.DB_HOST || "127.0.0.1"}:${process.env.DB_PORT || "3306"}/${database}`;

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "node prisma/seed.js",
  },
  datasource: {
    url,
  },
});
