import { NextRequest } from "next/server";
import { apiSuccess, apiError } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import path from "path";
import fs from "fs/promises";
import crypto from "crypto";
import sharp from "sharp";

export const dynamic = "force-dynamic";

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/png", "image/webp", "image/jpg"];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB limit for input, compressed down to ~60KB

export async function POST(req: NextRequest) {
  try {
    const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const rl = rateLimit(`proof_upload:${clientIp}`, 20, 15 * 60 * 1000);
    if (!rl.success) {
      return apiError(
        "Too many upload attempts. Please wait a few moments before trying again.",
        "RATE_LIMIT_EXCEEDED",
        429
      );
    }

    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return apiError("No payment proof file was uploaded.", "BAD_REQUEST", 400);
    }

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return apiError(
        "Invalid file type. Please upload a valid image screenshot (JPG, PNG, or WebP).",
        "UNSUPPORTED_MEDIA_TYPE",
        415
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      return apiError(
        "File is too large. Payment screenshot must be under 10 MB.",
        "PAYLOAD_TOO_LARGE",
        413
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    // Target upload directory on Hostinger NVMe disk: public/uploads/receipts/
    const uploadDir = path.join(process.cwd(), "public", "uploads", "receipts");
    await fs.mkdir(uploadDir, { recursive: true });

    const filename = `proof-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.webp`;
    const filePath = path.join(uploadDir, filename);

    let finalBuffer: Buffer;
    let finalSize: number;

    try {
      // High-performance WebP compression with EXIF auto-orientation
      finalBuffer = await sharp(buffer)
        .rotate() // Automatically orient mobile photos based on EXIF tag
        .resize({
          width: 1200,
          height: 1600,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({
          quality: 80, // Crisp legibility for TID and bank digits, but 90%+ smaller file size
          effort: 4,
        })
        .toBuffer();

      finalSize = finalBuffer.length;
      await fs.writeFile(filePath, finalBuffer);
    } catch (compressionErr) {
      console.warn("Sharp compression warning, saving raw image:", compressionErr);
      // Fallback: save original buffer if sharp fails on an unusual file
      const fallbackExt = file.name.split(".").pop()?.toLowerCase() || "jpg";
      const safeExt = ["jpg", "jpeg", "png", "webp"].includes(fallbackExt) ? fallbackExt : "jpg";
      const fallbackFilename = `proof-${Date.now()}-${crypto.randomBytes(4).toString("hex")}.${safeExt}`;
      const fallbackPath = path.join(uploadDir, fallbackFilename);
      await fs.writeFile(fallbackPath, buffer);

      return apiSuccess({
        url: `/uploads/receipts/${fallbackFilename}`,
        filename: file.name,
        originalSize: file.size,
        compressedSize: file.size,
      });
    }

    const publicUrl = `/uploads/receipts/${filename}`;

    return apiSuccess({
      url: publicUrl,
      filename: file.name,
      originalSize: file.size,
      compressedSize: finalSize,
      savedBytes: file.size - finalSize,
    });
  } catch (error) {
    console.error("Payment proof upload failed:", error);
    return apiError("Failed to upload payment proof. Please try again.", "INTERNAL_SERVER_ERROR", 500);
  }
}
