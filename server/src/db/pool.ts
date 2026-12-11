import { Pool, PoolClient, QueryResult, QueryResultRow } from 'pg';
import { env } from '../config/env.js';

export const pool = new Pool({
  connectionString: env.databaseUrl,
  ssl: env.pgSsl ? { rejectUnauthorized: false } : false,
  max: 20,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 5_000,
});

export interface DbAuthContext {
  userId?: string | null;
  roles?: string[];
}

/**
 * Executes a callback inside a PostgreSQL transaction with session variables
 * (`app.user_id`, `app.user_roles`) set via SET LOCAL so PostgreSQL RLS policies
 * apply consistently for both public and authenticated admin operations.
 */
export async function withDbContext<T>(
  ctx: DbAuthContext,
  fn: (client: PoolClient) => Promise<T>
): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(`SELECT set_config('app.user_id', $1, true)`, [ctx.userId ?? '']);
    await client.query(`SELECT set_config('app.user_roles', $1, true)`, [
      (ctx.roles ?? []).join(','),
    ]);
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function query<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<QueryResult<T>> {
  return pool.query<T>(text, params);
}
