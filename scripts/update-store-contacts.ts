import { prisma } from "../src/lib/prisma";

async function main() {
  const updates = [
    { key: "contact_email", value: "official@ameerperfumespk.com" },
    { key: "contact_phone", value: "+92 310 0988522" },
    { key: "whatsapp_phone", value: "+92 310 0988522" },
    { key: "contact_address", value: "Kohat Road, Near Sports Complex, Bannu, KPK, Pakistan" },
    { key: "store_address", value: "Kohat Road, Near Sports Complex, Bannu, KPK, Pakistan" },
    { key: "support_hours", value: "Mon - Sun: 8:00 AM - 5:00 PM PKT (Open 7 Days)" },
  ];

  for (const item of updates) {
    await prisma.storeSetting.upsert({
      where: { key: item.key },
      update: { value: item.value },
      create: { key: item.key, value: item.value, isPublic: true },
    });
    console.log(`[Store Settings] Updated ${item.key} -> ${item.value}`);
  }

  await prisma.$disconnect();
  console.log("Store settings updated successfully.");
}

main().catch((e) => {
  console.error("Failed to update store settings:", e);
  process.exit(1);
});
