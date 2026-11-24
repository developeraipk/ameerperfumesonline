import { NextRequest } from "next/server";
import { requireManagerOrAdmin } from "@/lib/auth-utils";
import { generateUploadSignature } from "@/lib/cloudinary";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";

export async function POST(req: NextRequest) {
  try {
    // Only authorized managers or admins can generate upload signatures
    await requireManagerOrAdmin();

    const body = await req.json().catch(() => ({}));
    const requestedFolder = typeof body.folder === "string" ? body.folder.trim() : "";

    // Security: Restrict uploads to approved Cloudinary asset folders
    const ALLOWED_FOLDERS = [
      "ameer-perfumes/products",
      "ameer-perfumes/categories",
      "ameer-perfumes/brand",
    ];

    const folder = ALLOWED_FOLDERS.includes(requestedFolder)
      ? requestedFolder
      : "ameer-perfumes/products";

    const signatureData = generateUploadSignature(folder);

    return apiSuccess({
      ...signatureData,
    });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to generate upload signature", "INTERNAL_SERVER_ERROR", 500);
  }
}
