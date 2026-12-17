import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

export const createPool = () => {
  if (!global._postgresPool) {
    const sslMode = (process.env.SQL_SSL || '').toLowerCase();
    const sslConfig =
      sslMode === 'true' || sslMode === 'require'
        ? { rejectUnauthorized: false }
        : sslMode === 'verify-full'
          ? { rejectUnauthorized: true }
          : undefined;

    const databaseUrl = process.env.DATABASE_URL?.trim();

    global._postgresPool = databaseUrl
      ? new Pool({
          connectionString: databaseUrl,
          ssl: sslConfig,
          max: 10,
          connectionTimeoutMillis: 15000,
        })
      : new Pool({
          host: process.env.SQL_HOST,
          port: process.env.SQL_PORT ? Number(process.env.SQL_PORT) : 5432,
          user: process.env.SQL_USER,
          password: process.env.SQL_PASSWORD,
          database: process.env.SQL_DB_NAME,
          ssl: sslConfig,
          max: 10,
          connectionTimeoutMillis: 15000,
        });

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

const pool = createPool();

export const db = drizzle(pool, { schema });
