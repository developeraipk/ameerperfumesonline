import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { apiSuccess, apiError } from "@/lib/api-response";
import { rateLimit } from "@/lib/rate-limit";
import { z } from "zod";

const contactSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(80),
  email: z.string().trim().email("Please provide a valid email address"),
  phone: z.string().trim().optional().nullable(),
  message: z.string().trim().min(10, "Message must be at least 10 characters").max(3000),
});

function sanitize(str: string): string {
  return str.replace(/<[^>]*>/g, "").trim();
}

export async function POST(req: NextRequest) {
  try {
    const clientIp = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
    const rl = rateLimit(`contact:${clientIp}`, 5, 15 * 60 * 1000);
    if (!rl.success) {
      return apiError(
        "Too many inquiries submitted from your network. Please wait a few minutes.",
        "RATE_LIMIT_EXCEEDED",
        429
      );
    }

    const body = await req.json();
    const parsed = contactSchema.safeParse(body);

    if (!parsed.success) {
      const issues = parsed.error.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      }));
      return apiError("Invalid contact submission", "VALIDATION_ERROR", 422, issues);
    }

    const inquiry = await prisma.contactInquiry.create({
      data: {
        name: sanitize(parsed.data.name),
        email: parsed.data.email.toLowerCase().trim(),
        phone: parsed.data.phone ? sanitize(parsed.data.phone) : null,
        message: sanitize(parsed.data.message),
        ipAddress: clientIp,
      },
    });

    return apiSuccess(
      {
        id: inquiry.id,
        message: "Thank you for reaching out to Ameer Perfumes. Our fragrance concierge will contact you shortly.",
      },
      201
    );
  } catch (error) {
    console.error("Contact inquiry submission failed:", error);
    return apiError("Unable to submit your inquiry at this moment. Please try again or reach us via WhatsApp.", "INTERNAL_SERVER_ERROR", 500);
  }
}
