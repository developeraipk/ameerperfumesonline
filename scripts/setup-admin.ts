import "dotenv/config";
import { UserService } from "../src/services/user-service";
import { prisma } from "../src/lib/prisma";

async function main() {
  const email = process.env.ADMIN_EMAIL || process.argv[2];
  const password = process.env.ADMIN_PASSWORD || process.argv[3];
  const name = process.env.ADMIN_NAME || process.argv[4] || "Ameer Administrator";

  if (!email || !password) {
    console.error("❌ Usage: npx tsx scripts/setup-admin.ts <email> <password> [name]");
    console.error("Or set ADMIN_EMAIL and ADMIN_PASSWORD in environment.");
    process.exit(1);
  }

  if (password.length < 8) {
    console.error("❌ Password must be at least 8 characters long.");
    process.exit(1);
  }

  console.log(`🔑 Setting up admin account for: ${email}...`);
  const admin = await UserService.createFirstAdmin({
    name,
    email,
    password,
  });

  console.log(`✅ Admin account configured successfully:`);
  console.log(`   ID:    ${admin.id}`);
  console.log(`   Name:  ${admin.name}`);
  console.log(`   Email: ${admin.email}`);
  console.log(`   Role:  ${admin.role}`);
}

main()
  .catch((e) => {
    console.error("❌ Admin setup error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
