import { readFile } from 'node:fs/promises';
import { connect } from './database.mjs';

const client = await connect();
try {
  await client.query(await readFile(new URL('seed.sql', import.meta.url), 'utf8'));
  console.log('Seeded 150 customers and 30,000 orders in the shop_example schema.');
} finally {
  await client.end();
}
