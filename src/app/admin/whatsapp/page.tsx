import { assertAdminPageAccess } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { WhatsAppManager } from "@/components/admin/whatsapp-manager";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { MessageCircle } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminWhatsAppPage() {
  await assertAdminPageAccess();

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

  const getVal = (key: string, fallback = "") =>
    settings.find((s) => s.key === key)?.value ?? fallback;

  const initialEnabled = getVal("whatsapp_enabled", "true") !== "false";
  const initialPhone = getVal("whatsapp_phone", "+92 310 0988522");
  const initialGreeting = getVal(
    "whatsapp_greeting",
    "Assalam-o-Alaikum! Welcome to Ameer Perfumes. How may our fragrance concierge assist you today?"
  );
  const initialLabel = getVal("whatsapp_label", "Ameer Fragrance Concierge");

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="WhatsApp Concierge"
        description="Configure the floating WhatsApp support bubble displayed across all storefront pages."
        icon={MessageCircle}
        iconColor="text-emerald-500"
      />
      <WhatsAppManager
        initialEnabled={initialEnabled}
        initialPhone={initialPhone}
        initialGreeting={initialGreeting}
        initialLabel={initialLabel}
      />
    </div>
  );
}
