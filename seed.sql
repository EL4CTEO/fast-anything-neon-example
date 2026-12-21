-- Test data only, and the same rows every time: nothing here is random.
-- Everything lives in its own schema, so other tables in the database are left alone.
BEGIN;
DROP SCHEMA IF EXISTS shop_example CASCADE;
CREATE SCHEMA shop_example;

CREATE TABLE shop_example.customers (
  id integer PRIMARY KEY,
  name text NOT NULL
);
CREATE TABLE shop_example.orders (
  id integer PRIMARY KEY,
  customer_id integer NOT NULL REFERENCES shop_example.customers (id),
  status text NOT NULL,
  total_cents integer NOT NULL
);

INSERT INTO shop_example.customers
SELECT n, 'Customer ' || lpad(n::text, 3, '0') FROM generate_series(1, 150) AS n;

INSERT INTO shop_example.orders
SELECT n,
       1 + (n * 7919) % 150,
       CASE WHEN n % 11 = 0 THEN 'refunded' ELSE 'paid' END,
       500 + (n * 104729::bigint % 45000)::integer
FROM generate_series(1, 30000) AS n;

CREATE INDEX orders_customer ON shop_example.orders (customer_id);
COMMIT;
ANALYZE shop_example.customers, shop_example.orders;
