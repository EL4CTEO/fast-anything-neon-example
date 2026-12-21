import { connect } from './database.mjs';

/** Revenue per customer, highest first. Asks the database once for every customer. */
async function revenue(client) {
  const { rows: customers } = await client.query(
    'SELECT id, name FROM shop_example.customers ORDER BY id',
  );
  const report = [];
  for (const { id, name } of customers) {
    const { rows: orders } = await client.query(
      "SELECT total_cents FROM shop_example.orders WHERE customer_id = $1 AND status = 'paid'",
      [id],
    );
    const cents = orders.reduce((sum, order) => sum + order.total_cents, 0);
    report.push({ id, name, orders: orders.length, cents });
  }
  return report.sort((a, b) => b.cents - a.cents || a.id - b.id);
}

const client = await connect({ readOnly: true });
try {
  for (const { name, orders, cents } of await revenue(client))
    console.log(`${name}\t${orders}\t${(cents / 100).toFixed(2)}`);
} finally {
  await client.end();
}
