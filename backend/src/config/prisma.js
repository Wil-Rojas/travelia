import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../../generated/prisma/client.js';

const database = process.env.DB_NAME || process.env.DATABASE_NAME || 'travelia_bd';
if (process.env.DATABASE_NAME && process.env.DB_NAME && process.env.DATABASE_NAME !== process.env.DB_NAME)
  throw new Error('DATABASE_NAME y DB_NAME deben coincidir.');
if (process.env.DATABASE_URL && new URL(process.env.DATABASE_URL).pathname.slice(1) !== database)
  throw new Error('DATABASE_URL apunta a otra base de datos.');

// Mantener el mismo origen y CA del pool heredado; sin exponer la conexión.
const ca = process.env.DB_SSL_CA_PATH?.trim() ? await readFile(process.env.DB_SSL_CA_PATH.trim()) : undefined;
const adapter = new PrismaMariaDb({
  host: process.env.DB_HOST || process.env.DATABASE_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT || process.env.DATABASE_PORT || 3306),
  user: process.env.DB_USER || process.env.DATABASE_USER || 'root',
  password: process.env.DB_PASSWORD ?? process.env.DATABASE_PASSWORD ?? '',
  database,
  connectionLimit: 5,
  ...(ca ? { ssl: { ca, rejectUnauthorized: true } } : {})
});

export const prisma = new PrismaClient({ adapter });
export const connectPrisma = async () => prisma.$connect();
export const closePrisma = async () => prisma.$disconnect();
