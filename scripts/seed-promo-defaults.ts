import { prisma } from "../src/lib/prisma";

async function main() {
  const defaults = [
    { key: "promo_popup_enabled", value: "true" },
    { key: "promo_popup_badge", value: "11.11 EXCLUSIVE EVENT" },
    { key: "promo_popup_title", value: "11.11 Fragrance Event" },
    { key: "promo_popup_discount_tag", value: "Flat 20% Off Storewide" },
    {
      key: "promo_popup_message",
      value:
        "Celebrate 11.11 with exclusive privileges across our signature Extrait de Parfum creations. Hand-blended with pure oils and complimentary nationwide delivery.",
    },
    { key: "promo_popup_coupon", value: "1111SALE" },
    { key: "promo_popup_btn_text", value: "Shop 11.11 Deals" },
    { key: "promo_popup_link", value: "/shop" },
    {
      key: "promo_popup_footnote",
      value: "Complimentary nationwide express delivery on orders over Rs. 2,500",
    },
    { key: "promo_popup_delay", value: "2" },
  ];

  for (const item of defaults) {
    await prisma.storeSetting.upsert({
      where: { key: item.key },
      create: { key: item.key, value: item.value, isPublic: true },
      update: { value: item.value },
    });
  }

  console.log("Promo settings successfully seeded to MariaDB.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
