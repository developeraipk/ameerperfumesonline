import "dotenv/config";
import { prisma } from "../src/lib/prisma";

async function cleanDeploymentData() {
  console.log("🧹 Starting database cleanup for production deployment...\n");

  // 1. Clean Orders & Financial Transaction Data
  console.log("1. Deleting test orders, payments, order items, coupon usages...");
  const delPayments = await prisma.payment.deleteMany({});
  console.log(`   - Deleted ${delPayments.count} payments`);

  const delOrderItems = await prisma.orderItem.deleteMany({});
  console.log(`   - Deleted ${delOrderItems.count} order items`);

  const delCouponUsages = await prisma.couponUsage.deleteMany({});
  console.log(`   - Deleted ${delCouponUsages.count} coupon usages`);

  const delOrders = await prisma.order.deleteMany({});
  console.log(`   - Deleted ${delOrders.count} orders`);

  // 2. Clean Reviews
  console.log("\n2. Deleting test reviews...");
  const delReviews = await prisma.review.deleteMany({});
  console.log(`   - Deleted ${delReviews.count} reviews`);

  // 3. Clean Carts and Wishlists
  console.log("\n3. Deleting temporary carts & wishlists...");
  const delCartItems = await prisma.cartItem.deleteMany({});
  const delCarts = await prisma.cart.deleteMany({});
  const delWishlistItems = await prisma.wishlistItem.deleteMany({});
  const delWishlists = await prisma.wishlist.deleteMany({});
  console.log(`   - Deleted ${delCartItems.count} cart items, ${delCarts.count} carts`);
  console.log(`   - Deleted ${delWishlistItems.count} wishlist items, ${delWishlists.count} wishlists`);

  // 4. Clean Audit Logs
  console.log("\n4. Deleting test audit logs...");
  const delAuditLogs = await prisma.auditLog.deleteMany({});
  console.log(`   - Deleted ${delAuditLogs.count} audit logs`);

  // 5. Clean Inventory Movements & Restore Standard Stock Quantities
  console.log("\n5. Cleaning test inventory movements and standardizing stock...");
  const delMovements = await prisma.inventoryMovement.deleteMany({});
  console.log(`   - Deleted ${delMovements.count} inventory movement logs`);

  // Standardize inventory stock
  const variants = await prisma.productVariant.findMany({});
  for (const v of variants) {
    let cleanStock = 50;
    if (v.size.includes("100ml")) cleanStock = 30;
    if (v.size.includes("50ml")) cleanStock = 50;
    if (v.size.includes("30ml") || v.size.includes("12ml") || v.size.includes("6ml")) cleanStock = 60;

    await prisma.productVariant.update({
      where: { id: v.id },
      data: {
        stockQuantity: cleanStock,
        isAvailable: true,
      },
    });

    await prisma.inventoryMovement.create({
      data: {
        variantId: v.id,
        type: "OPENING",
        quantityChange: cleanStock,
        quantityAfter: cleanStock,
        reason: "Initial warehouse inventory load for production",
      },
    });
  }
  console.log(`   - Standardized stock across ${variants.length} product variants`);

  // 6. Clean and Reset Coupons
  console.log("\n6. Cleaning test coupons and resetting usage counts...");
  await prisma.coupon.deleteMany({
    where: { code: "2026" },
  });
  await prisma.coupon.updateMany({
    data: { usageCount: 0 },
  });
  console.log("   - Removed test coupon '2026' and reset all usage counts to 0");

  // 7. Clean Test Users
  console.log("\n7. Cleaning test user accounts...");
  const testUserConditions = [
    { email: { startsWith: "e2e_cust_" } },
    { email: { startsWith: "inactive_" } },
    { email: "auth.test.customer@example.com" },
    { email: "auth.test.staff@example.com" },
    { email: "guest-reviews@ameerperfumes.pk" },
    { email: "hassan@emil.com" },
  ];

  for (const cond of testUserConditions) {
    const usersToDelete = await prisma.user.findMany({ where: cond, select: { id: true, email: true } });
    for (const u of usersToDelete) {
      await prisma.address.deleteMany({ where: { userId: u.id } });
      await prisma.account.deleteMany({ where: { userId: u.id } });
      await prisma.session.deleteMany({ where: { userId: u.id } });
      await prisma.user.delete({ where: { id: u.id } });
    }
  }
  console.log("   - Deleted all automated E2E test users and dummy customer accounts");

  // 8. Ensure Master Admin account exists with official domain email
  console.log("\n8. Verifying Admin accounts...");
  const masterAdminEmail = "masteradmin@ameerperfumes.pk";
  const existingMasterAdmin = await prisma.user.findFirst({
    where: {
      OR: [
        { email: masterAdminEmail },
        { email: "auth.test.admin@example.com" },
      ],
    },
  });

  if (existingMasterAdmin) {
    await prisma.user.update({
      where: { id: existingMasterAdmin.id },
      data: {
        email: masterAdminEmail,
        name: "Ameer Master Admin",
        role: "ADMIN",
        isActive: true,
      },
    });
    console.log(`   - Updated Master Admin account to: ${masterAdminEmail} (Role: ADMIN)`);
  }

  // 9. Polish Product Descriptions and Slugs
  console.log("\n9. Polishing product descriptions and catalog details...");
  // Dhoon Desert
  const dhoon = await prisma.product.findFirst({ where: { OR: [{ slug: "oud" }, { slug: "dhoon-desert" }] } });
  if (dhoon) {
    await prisma.product.update({
      where: { id: dhoon.id },
      data: {
        slug: "dhoon-desert",
        shortDescription: "A majestic oriental composition infused with rare agarwood, smoky incense, and desert rose.",
        description:
          "Dhoon Desert captures the timeless mystique of Arabian sand dunes at dusk. Formulated with smoky incense, pink pepper, Tuscan leather, and deep royal agarwood, this artisanal Extrait de Parfum leaves an unforgettable trail of royal warmth and sophisticated sillage.",
      },
    });
    console.log("   - Polished 'Dhoon Desert' copy and updated slug to 'dhoon-desert'");
  }

  // 9pm
  const ninePm = await prisma.product.findFirst({ where: { slug: "9pm-ameer" } });
  if (ninePm) {
    await prisma.product.update({
      where: { id: ninePm.id },
      data: {
        shortDescription: "An irresistible nocturnal blend of sweet amber, fresh apple, and warm spicy woods crafted for legendary longevity.",
        description:
          "9pm by Ameer Perfumes is a modern masterpiece designed for evening allure. Blending crisp bergamot, cinnamon, and wild lavender over a rich foundation of vanilla, tonka bean, and amber, it delivers remarkable projection and magnetic sillage that lasts all night.",
      },
    });
    console.log("   - Polished '9pm' copy");
  }

  // Blue & Nawab of Oud
  const blueNawab = await prisma.product.findFirst({ where: { slug: "blue-nawab-of-oud" } });
  if (blueNawab) {
    await prisma.product.update({
      where: { id: blueNawab.id },
      data: {
        shortDescription: "An exclusive dual-flacon connoisseur bundle featuring fresh aquatic charisma and regal oud sillage.",
        description:
          "Experience the ultimate olfactory harmony with the Blue & Nawab of Oud Luxury Bundle. Combining the invigorating crispness of oceanic citrus with the rich, ceremonial depth of aged Cambodian agarwood, this artisanal set is presented in handcrafted collector flacons.",
      },
    });
    console.log("   - Polished 'Blue & Nawab of Oud' copy");
  }

  console.log("\n✨ Database cleanup completed successfully! Ready for production deployment.");
}

cleanDeploymentData()
  .catch((err) => {
    console.error("❌ Cleanup error:", err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
