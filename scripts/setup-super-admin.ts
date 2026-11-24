import "dotenv/config";
import { UserService } from "../src/services/user-service";
import { prisma } from "../src/lib/prisma";

async function main() {
  const email = process.env.SUPER_ADMIN_EMAIL || process.argv[2] || "superadmin@ameerperfumes.pk";
  const password = process.env.SUPER_ADMIN_PASSWORD || process.argv[3] || "SuperAdmin@2026!";
  const name = process.env.SUPER_ADMIN_NAME || process.argv[4] || "Zahid Ameer (Super Admin)";
  const phone = process.env.SUPER_ADMIN_PHONE || process.argv[5] || "+92 300 1234567";

  console.log(`🔑 Configuring SUPER_ADMIN account for: ${email}...`);
  const admin = await UserService.createOrPromoteSuperAdmin({
    name,
    email,
    password,
    phone,
  });

  console.log(`✅ SUPER_ADMIN account configured successfully:`);
  console.log(`   ID:    ${admin.id}`);
  console.log(`   Name:  ${admin.name}`);
  console.log(`   Email: ${admin.email}`);
  console.log(`   Role:  ${admin.role}`);
  console.log(`   Phone: ${admin.phone}`);
}

main()
  .catch((e) => {
    console.error("❌ Super Admin setup error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
