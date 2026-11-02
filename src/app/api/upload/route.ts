import { NextRequest } from "next/server";
import { requireManagerOrAdmin } from "@/lib/auth-utils";
import { deleteCloudinaryAsset } from "@/lib/cloudinary";
import { prisma } from "@/lib/prisma";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";

export async function DELETE(req: NextRequest) {
  try {
    await requireManagerOrAdmin();

    const { searchParams } = new URL(req.url);
    const publicId = searchParams.get("publicId");
    const imageId = searchParams.get("imageId");

    if (!publicId && !imageId) {
      return apiError("publicId or imageId is required", "BAD_REQUEST", 400);
    }

    if (imageId) {
      const img = await prisma.productImage.findUnique({ where: { id: imageId } });
      if (img) {
        await deleteCloudinaryAsset(img.publicId);
        await prisma.productImage.delete({ where: { id: imageId } });
      }
    } else if (publicId) {
      await deleteCloudinaryAsset(publicId);
      await prisma.productImage.deleteMany({ where: { publicId } });
    }

    return apiSuccess({ message: "Asset removed successfully." });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to delete asset", "INTERNAL_SERVER_ERROR", 500);
  }
}
