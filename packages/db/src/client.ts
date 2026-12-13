import { attachDatabasePool } from '@vercel/functions';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';

import * as schema from './schema';

function createDb() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is not set. Copy .env.example to .env at the repo root.');
  }
  // node-postgres works with local Postgres and with Neon's pooled connection string.
  const pool = new Pool({ connectionString, max: 10 });
  // Neon closes idle connections when it goes to sleep. Without a listener, that
  // error would crash the server; the pool replaces the connection by itself.
  pool.on('error', (error) => console.warn('Lost an idle database connection:', error.message));
  // Closes idle connections before Vercel pauses the server. Does nothing elsewhere.
  attachDatabasePool(pool);
  return drizzle({ client: pool, schema });
}

export type Database = ReturnType<typeof createDb>;

// Reuse one pool across hot reloads in development.
const globalForDb = globalThis as unknown as { walletwizDb?: Database };

export const db: Database = globalForDb.walletwizDb ?? createDb();

if (process.env.NODE_ENV !== 'production') {
  globalForDb.walletwizDb = db;
}
