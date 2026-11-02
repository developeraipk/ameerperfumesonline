import { NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth-utils";
import { addressSchema } from "@/lib/validations/address";
import { apiSuccess, apiError } from "@/lib/api-response";
import { AppError } from "@/lib/exceptions";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const user = await requireAuth();

    const addresses = await prisma.address.findMany({
      where: { userId: user.id },
      orderBy: [{ isDefaultShipping: "desc" }, { createdAt: "desc" }],
    });

    return apiSuccess({ addresses });
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to fetch addresses", "INTERNAL_SERVER_ERROR", 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await requireAuth();
    const body = await req.json();
    const parsed = addressSchema.safeParse(body);

    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => ({ field: i.path.join("."), message: i.message }));
      return apiError("Validation failed", "VALIDATION_ERROR", 422, issues);
    }

    const data = parsed.data;

    // If marked default, unset prior defaults within a transaction
    const address = await prisma.$transaction(async (tx) => {
      if (data.isDefaultShipping) {
        await tx.address.updateMany({
          where: { userId: user.id, isDefaultShipping: true },
          data: { isDefaultShipping: false },
        });
      }
      if (data.isDefaultBilling) {
        await tx.address.updateMany({
          where: { userId: user.id, isDefaultBilling: true },
          data: { isDefaultBilling: false },
        });
      }

      return tx.address.create({
        data: {
          userId: user.id,
          fullName: data.fullName,
          phone: data.phone,
          addressLine1: data.addressLine1,
          addressLine2: data.addressLine2 || null,
          city: data.city,
          province: data.province,
          postalCode: data.postalCode || null,
          country: "Pakistan",
          isDefaultShipping: data.isDefaultShipping,
          isDefaultBilling: data.isDefaultBilling,
        },
      });
    });

    return apiSuccess({ address, message: "Address added successfully." }, 201);
  } catch (error) {
    if (error instanceof AppError) {
      return apiError(error.message, error.code, error.statusCode);
    }
    return apiError("Failed to create address", "INTERNAL_SERVER_ERROR", 500);
  }
}
