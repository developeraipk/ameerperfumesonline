import { prisma } from "../src/lib/prisma";

async function main() {
  const indexes = (await prisma.$queryRaw`
    SELECT TABLE_NAME, INDEX_NAME, GROUP_CONCAT(COLUMN_NAME ORDER BY SEQ_IN_INDEX) as COLS, NON_UNIQUE 
    FROM information_schema.STATISTICS 
    WHERE TABLE_SCHEMA = DATABASE() 
    GROUP BY TABLE_NAME, INDEX_NAME, NON_UNIQUE 
    ORDER BY TABLE_NAME, INDEX_NAME
  `) as { TABLE_NAME: string; INDEX_NAME: string; COLS: string; NON_UNIQUE: number | bigint }[];

  console.log("=== COMPOSITE & SINGLE INDEXES BY TABLE ===");
  for (const idx of indexes) {
    console.log(`${idx.TABLE_NAME.padEnd(20)} | ${idx.INDEX_NAME.padEnd(35)} | cols: ${idx.COLS.padEnd(35)} | unique: ${Number(idx.NON_UNIQUE) === 0 ? "YES" : "NO"}`);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
