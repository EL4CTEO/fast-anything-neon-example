import { connect } from './database.mjs';

/** Revenue per customer, highest first. The database adds up the orders in one query. */
async function revenue(client) {
  const { rows } = await client.query(`
    SELECT c.id, c.name, count(o.id)::integer AS orders, coalesce(sum(o.total_cents), 0)::integer AS cents
    FROM shop_example.customers c
    LEFT JOIN shop_example.orders o ON o.customer_id = c.id AND o.status = 'paid'
    GROUP BY c.id, c.name
    ORDER BY cents DESC, c.id
  `);
  return rows;
}

const client = await connect({ readOnly: true });
try {
  for (const { name, orders, cents } of await revenue(client))
    console.log(`${name}\t${orders}\t${(cents / 100).toFixed(2)}`);
} finally {
  await client.end();
}
