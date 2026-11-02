import { apiSuccess } from "@/lib/api-response";

export async function GET() {
  return apiSuccess({
    status: "healthy",
    store: "Ameer Perfumes",
    market: "Pakistan (PKR)",
    version: "1.0.0",
    timestamp: new Date().toISOString(),
  });
}
