import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema';

declare global {
  var _postgresPool: Pool | undefined;
}

export const createPool = () => {
  if (!global._postgresPool) {
    global._postgresPool = new Pool({
      host: process.env.SQL_HOST,
      user: process.env.SQL_USER,
      password: process.env.SQL_PASSWORD,
      database: process.env.SQL_DB_NAME,
      port: 5432,
      max: 10,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 15000,
      keepAlive: true,
    });

    // Handle background pool errors gracefully (e.g. scale-to-zero standby / idle connection drops)
    global._postgresPool.on('error', (err: any) => {
      // Avoid uncaught exceptions from background idle disconnects
      if (err?.message?.includes('timeout') || err?.message?.includes('terminated') || err?.message?.includes('closed')) {
        // Expected behavior when Cloud SQL scales to zero or closes idle sockets
        return;
      }
      console.warn('Postgres pool background notification:', err?.message || err);
    });
  }
  return global._postgresPool;
};

export const pool = createPool();
export const db = drizzle(pool, { schema });
