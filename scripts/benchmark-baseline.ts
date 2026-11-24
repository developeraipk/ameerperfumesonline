import { prisma } from "../src/lib/prisma";
import { ProductService } from "../src/services/product-service";
import { AdminService } from "../src/services/admin-service";
import { FragranceGender } from "@prisma/client";

async function measure(name: string, fn: () => Promise<unknown>, iterations = 10) {
  // Warm up
  await fn();

  const times: number[] = [];
  for (let i = 0; i < iterations; i++) {
    const t0 = performance.now();
    await fn();
    times.push(performance.now() - t0);
  }

  const avg = times.reduce((a, b) => a + b, 0) / times.length;
  const min = Math.min(...times);
  const max = Math.max(...times);
  console.log(`BENCHMARK: ${name.padEnd(45)} | Avg: ${avg.toFixed(2)}ms | Min: ${min.toFixed(2)}ms | Max: ${max.toFixed(2)}ms`);
  return { name, avg, min, max };
}

async function run() {
  console.log("=== RUNNING POST-OPTIMIZATION BENCHMARKS ===");

  await measure("1. Homepage Bestsellers (5 items)", async () => {
    return ProductService.getBestsellers(5);
  });

  await measure("2. PDP Lookup (Product by Slug)", async () => {
    return ProductService.getProductBySlug("oud-royale");
  });

  await measure("3. Shop Catalog Filter (Gender: MEN)", async () => {
    return ProductService.getProducts({ gender: FragranceGender.MEN, limit: 12 });
  });

  await measure("4. Shop Catalog Full Scan (Search: 'oud')", async () => {
    return ProductService.getProducts({ search: "oud", limit: 12 });
  });

  await measure("5. Admin Dashboard Metrics (Counts & Sums)", async () => {
    return AdminService.getDashboardMetrics();
  });

  await measure("6. Active Categories with Count", async () => {
    return ProductService.getCategories();
  });
}

run()
  .catch(console.error)
  .finally(() => prisma.$disconnect());
