import { prisma } from "../src/lib/prisma";

async function explain(title: string, sql: string) {
  console.log(`\n=== EXPLAIN: ${title} ===`);
  console.log(`SQL: ${sql}`);
  const plan = (await prisma.$queryRawUnsafe(`EXPLAIN ${sql}`)) as Record<string, unknown>[];
  console.table(plan);
}

async function run() {
  await explain(
    "1. Homepage Bestsellers",
    "SELECT id, name, created_at FROM products WHERE status = 'ACTIVE' AND is_bestseller = 1 ORDER BY created_at DESC LIMIT 5"
  );

  await explain(
    "2. Customer Orders History",
    "SELECT id, user_id, created_at FROM orders WHERE user_id = 'test_user_id' ORDER BY created_at DESC LIMIT 5"
  );

  await explain(
    "3. PDP Approved Reviews",
    "SELECT id, product_id, is_approved, created_at FROM reviews WHERE product_id = 'test_product_id' AND is_approved = 1 ORDER BY created_at DESC"
  );

  await explain(
    "4. Catalog Filter by Gender",
    "SELECT id, name, created_at FROM products WHERE status = 'ACTIVE' AND gender = 'MEN' ORDER BY created_at DESC LIMIT 12"
  );
}

run()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
