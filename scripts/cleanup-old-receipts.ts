import path from "path";
import fs from "fs/promises";

/**
 * Utility script to clean up payment proof screenshots older than a retention threshold (e.g. 60 days).
 * Run manually or schedule via hostinger cron:
 *   npx tsx scripts/cleanup-old-receipts.ts [retentionDays]
 */
async function cleanupOldReceipts(retentionDays = 60) {
  const receiptsDir = path.join(process.cwd(), "public", "uploads", "receipts");
  const maxAgeMs = retentionDays * 24 * 60 * 60 * 1000;
  const now = Date.now();

  try {
    const files = await fs.readdir(receiptsDir);
    let deletedCount = 0;
    let reclaimedBytes = 0;

    for (const file of files) {
      if (file === ".gitkeep") continue;

      const filePath = path.join(receiptsDir, file);
      try {
        const stats = await fs.stat(filePath);
        const ageMs = now - stats.mtimeMs;

        if (ageMs > maxAgeMs) {
          reclaimedBytes += stats.size;
          await fs.unlink(filePath);
          deletedCount++;
        }
      } catch (err) {
        console.warn(`Failed to inspect/delete file ${file}:`, err);
      }
    }

    const reclaimedMB = (reclaimedBytes / (1024 * 1024)).toFixed(2);
    console.log(
      `[Receipts Cleanup] Scanned ${files.length} receipts. Removed ${deletedCount} files older than ${retentionDays} days. Reclaimed ${reclaimedMB} MB of disk space.`
    );
  } catch (err: unknown) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") {
      console.log("[Receipts Cleanup] Receipts directory does not exist yet. Nothing to clean.");
      return;
    }
    console.error("[Receipts Cleanup] Error during cleanup:", err);
  }
}

const daysArg = parseInt(process.argv[2] || "60", 10);
cleanupOldReceipts(daysArg);
