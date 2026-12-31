import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const settings = await prisma.storeSetting.findMany({
      where: {
        key: {
          in: [
            "bank_name",
            "bank_account_title",
            "bank_account_number",
            "bank_iban",
            "jazzcash_account_number",
            "jazzcash_account_title",
            "easypaisa_account_number",
            "easypaisa_account_title",
            "free_delivery_nationwide_enabled",
            "free_delivery_nationwide_start_date",
            "free_delivery_nationwide_end_date",
            "free_delivery_nationwide_label",
            "contact_phone",
            "contact_email",
            "contact_address",
            "support_hours",
          ],
        },
      },
    });

    const settingsMap: Record<string, string> = {};
    for (const s of settings) {
      settingsMap[s.key] = s.value;
    }

    // Check if free delivery campaign is currently active
    const isFreeEnabled = settingsMap["free_delivery_nationwide_enabled"] === "true";
    const startStr = settingsMap["free_delivery_nationwide_start_date"]?.trim();
    const endStr = settingsMap["free_delivery_nationwide_end_date"]?.trim();

    let isNationwideFreeActive = false;
    if (isFreeEnabled) {
      const now = new Date();
      const startDate = startStr ? new Date(`${startStr}T00:00:00`) : null;
      const endDate = endStr ? new Date(`${endStr}T23:59:59`) : null;

      const afterStart = !startDate || isNaN(startDate.getTime()) || now >= startDate;
      const beforeEnd = !endDate || isNaN(endDate.getTime()) || now <= endDate;

      isNationwideFreeActive = afterStart && beforeEnd;
    }

    return NextResponse.json(
      {
        success: true,
        data: {
          bankName: settingsMap["bank_name"] || "Meezan Bank",
          bankTitle: settingsMap["bank_account_title"] || "Ameer Perfumes (Pvt) Ltd",
          bankNumber: settingsMap["bank_account_number"] || "0102-0105829101",
          bankIban: settingsMap["bank_iban"] || "PK36 MEZN 0001 0201 0582 9101",
          jazzcashNumber: settingsMap["jazzcash_account_number"] || "03328847147",
          jazzcashTitle: settingsMap["jazzcash_account_title"] || "Muhammad hassan",
          easypaisaNumber: settingsMap["easypaisa_account_number"] || "03299969277",
          easypaisaTitle: settingsMap["easypaisa_account_title"] || "Taimur Khan",
          isNationwideFreeActive,
          nationwideFreeLabel: settingsMap["free_delivery_nationwide_label"] || "Free Delivery All Over Pakistan",
          nationwideFreeStartDate: startStr || null,
          nationwideFreeEndDate: endStr || null,
          contactPhone: settingsMap["contact_phone"] || "+92 310 0988522",
          contactEmail: settingsMap["contact_email"] || "official@ameerperfumespk.com",
          contactAddress: settingsMap["contact_address"] || "Kohat Road, Near Sports Complex, Bannu, KPK, Pakistan",
          supportHours: settingsMap["support_hours"] || "Mon - Sun: 8:00 AM - 5:00 PM PKT (Open 7 Days)",
        },
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        },
      }
    );
  } catch (error) {
    console.error("Public settings fetch error:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch settings" },
      { status: 500 }
    );
  }
}
