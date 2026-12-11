import { Client } from 'pg';
import { env } from '../config/env.js';

async function ensureDatabase() {
  const url = new URL(env.databaseUrl);
  const dbName = url.pathname.replace(/^\//, '');
  if (!dbName || !/^[a-zA-Z0-9_]+$/.test(dbName)) {
    throw new Error(`Invalid database name in DATABASE_URL: "${dbName}"`);
  }

  // Connect to default 'postgres' database to check/create target DB
  const adminUrl = new URL(env.databaseUrl);
  adminUrl.pathname = '/postgres';

  const client = new Client({
    connectionString: adminUrl.toString(),
    ssl: env.pgSsl ? { rejectUnauthorized: false } : false,
  });

  await client.connect();
  try {
    const exists = await client.query('SELECT 1 FROM pg_database WHERE datname = $1', [dbName]);
    if (exists.rowCount && exists.rowCount > 0) {
      console.log(`[DB] Database "${dbName}" already exists.`);
    } else {
      await client.query(`CREATE DATABASE "${dbName}"`);
      console.log(`[DB] Created database "${dbName}".`);
    }
  } finally {
    await client.end();
  }
}

ensureDatabase().catch((err) => {
  console.error('[DB] Could not connect to PostgreSQL:', err.message || err);
  process.exit(1);
});
