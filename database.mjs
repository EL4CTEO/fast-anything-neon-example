import pg from 'pg';

/** Connects with DATABASE_URL. The value is never printed. */
export async function connect({ readOnly = false } = {}) {
  if (!process.env.DATABASE_URL) throw new Error('Set DATABASE_URL to a Neon branch with test data.');
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();
  if (readOnly) await client.query('SET default_transaction_read_only = on');
  return client;
}
