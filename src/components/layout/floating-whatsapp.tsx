import { prisma } from "@/lib/prisma";
import { FloatingWhatsAppClient } from "./floating-whatsapp-client";

export async function FloatingWhatsApp() {
  let enabled = true;
  let phone = "+92 310 0988522";
  let greeting =
    "Assalam-o-Alaikum! Welcome to Ameer Perfumes. How may our fragrance concierge assist you today?";
  let label = "Ameer Concierge";

  try {
    const settings = await prisma.storeSetting.findMany({
      where: {
        key: {
          in: [
            "whatsapp_enabled",
            "whatsapp_phone",
            "whatsapp_greeting",
            "whatsapp_label",
          ],
        },
      },
    });

    const getVal = (key: string, fallback: string) =>
      settings.find((s) => s.key === key)?.value ?? fallback;

    enabled = getVal("whatsapp_enabled", "true") !== "false";
    phone = getVal("whatsapp_phone", phone);
    greeting = getVal("whatsapp_greeting", greeting);
    label = getVal("whatsapp_label", label);
  } catch (error) {
    console.error("Failed to load WhatsApp settings:", error);
  }

  if (!enabled || !phone.trim()) {
    return null;
  }

  return (
    <FloatingWhatsAppClient
      phone={phone}
      greeting={greeting}
      label={label}
    />
  );
}
