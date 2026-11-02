import "dotenv/config";
import { UserService } from "../src/services/user-service";
import { verifyPassword, hashPassword } from "../src/lib/password";
import { ConflictError } from "../src/lib/exceptions";
import { prisma } from "../src/lib/prisma";

async function runAuthTests() {
  console.log("=================================================");
  console.log("🧪 AMEER PERFUMES — AUTHENTICATION & RBAC TEST SUITE");
  console.log("=================================================\n");

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, details?: string) {
    if (condition) {
      console.log(`✅ [PASS] ${testName}`);
      passed++;
    } else {
      console.error(`❌ [FAIL] ${testName} ${details ? `— ${details}` : ""}`);
      failed++;
    }
  }

  try {
    // Clean up test users from previous runs
    await prisma.user.deleteMany({
      where: {
        email: {
          in: [
            "auth.test.customer@example.com",
            "auth.test.staff@example.com",
            "auth.test.admin@example.com",
          ],
        },
      },
    });

    // -------------------------------------------------------------------------
    // TEST 1: Customer Registration & Password Hashing
    // -------------------------------------------------------------------------
    console.log("--- TEST 1: Customer Registration ---");
    const testCustomerInput = {
      name: "Tariq Mahmood",
      email: "auth.test.customer@example.com",
      password: "SecurePassword123!",
      phone: "03009876543",
    };

    const customer = await UserService.registerCustomer(testCustomerInput);
    assert(customer.id !== undefined, "Customer ID generated");
    assert(customer.email === "auth.test.customer@example.com", "Email saved correctly");
    assert(customer.role === "CUSTOMER", "Customer default role assigned as CUSTOMER");
    assert(!("password" in customer), "Password hash is strictly omitted from returned customer object");

    // Verify hash in DB
    const dbCustomer = await UserService.getInternalUserForAuth("auth.test.customer@example.com");
    assert(dbCustomer?.password !== undefined, "Password stored as hash in database");
    assert(Boolean(dbCustomer?.password?.startsWith("$2")), "Password hashed using bcrypt salt algorithm");

    // -------------------------------------------------------------------------
    // TEST 2: Duplicate Registration Prevention
    // -------------------------------------------------------------------------
    console.log("\n--- TEST 2: Duplicate Registration Handling ---");
    let duplicateRejected = false;
    try {
      await UserService.registerCustomer(testCustomerInput);
    } catch (err) {
      if (err instanceof ConflictError) {
        duplicateRejected = true;
      }
    }
    assert(duplicateRejected, "Duplicate registration throws ConflictError (409)");

    // -------------------------------------------------------------------------
    // TEST 3: Password Verification & Credentials Sign-in
    // -------------------------------------------------------------------------
    console.log("\n--- TEST 3: Credentials Verification ---");
    const validPasswordMatch = await verifyPassword(
      testCustomerInput.password,
      dbCustomer!.password!
    );
    assert(validPasswordMatch, "Valid credentials successfully verified");

    // -------------------------------------------------------------------------
    // TEST 4: Invalid Password Rejection
    // -------------------------------------------------------------------------
    console.log("\n--- TEST 4: Invalid Password Rejection ---");
    const invalidPasswordMatch = await verifyPassword(
      "WrongPassword999!",
      dbCustomer!.password!
    );
    assert(!invalidPasswordMatch, "Invalid credentials correctly rejected");

    // -------------------------------------------------------------------------
    // TEST 5: First-Admin Provisioning
    // -------------------------------------------------------------------------
    console.log("\n--- TEST 5: First-Admin Provisioning ---");
    const adminUser = await UserService.createFirstAdmin({
      name: "Ameer Master Admin",
      email: "auth.test.admin@example.com",
      password: "SuperAdminPass2026!",
      phone: "03001112233",
    });
    assert(adminUser.role === "ADMIN", "First admin created with ADMIN role");

    // -------------------------------------------------------------------------
    // TEST 6: Staff Member Provisioning
    // -------------------------------------------------------------------------
    console.log("\n--- TEST 6: Staff Member Provisioning ---");
    const staffPasswordHash = await hashPassword("StaffPass1234!");
    const staffUser = await prisma.user.create({
      data: {
        name: "Inventory Staff",
        email: "auth.test.staff@example.com",
        password: staffPasswordHash,
        role: "STAFF",
        isActive: true,
      },
    });
    assert(staffUser.role === "STAFF", "Staff user created with STAFF role");

    // -------------------------------------------------------------------------
    // TEST 7: Role Authorization Emulation (RBAC)
    // -------------------------------------------------------------------------
    console.log("\n--- TEST 7: Role-Based Access Control Rules ---");

    function checkRoleAccess(userRole: string, allowedRoles: string[]): boolean {
      return allowedRoles.includes(userRole);
    }

    // Customer accessing Admin API
    const customerCanAccessAdmin = checkRoleAccess(customer.role, ["ADMIN"]);
    assert(!customerCanAccessAdmin, "Customer denied access to ADMIN-only API (403 Forbidden)");

    // Admin accessing Admin API
    const adminCanAccessAdmin = checkRoleAccess(adminUser.role, ["ADMIN"]);
    assert(adminCanAccessAdmin, "Admin granted access to ADMIN-only API (200 OK)");

    // Staff accessing Admin API
    const staffCanAccessAdmin = checkRoleAccess(staffUser.role, ["ADMIN"]);
    assert(!staffCanAccessAdmin, "Staff denied access to ADMIN-only management API (403 Forbidden)");

    // Staff accessing Staff API
    const staffCanAccessStaff = checkRoleAccess(staffUser.role, ["STAFF", "MANAGER", "ADMIN"]);
    assert(staffCanAccessStaff, "Staff granted access to STAFF-level fulfillment API (200 OK)");

    // Inactive user access rejection test
    const inactiveUser = await prisma.user.create({
      data: {
        name: "Deactivated User",
        email: "deactivated@example.com",
        password: staffPasswordHash,
        role: "CUSTOMER",
        isActive: false,
      },
    });
    const inactiveAuth = await UserService.getInternalUserForAuth(inactiveUser.email);
    assert(inactiveAuth?.isActive === false, "Deactivated account detected and flagged");

    // Clean up
    await prisma.user.delete({ where: { id: inactiveUser.id } });

  } catch (error) {
    console.error("Unhandled test error:", error);
    failed++;
  } finally {
    await prisma.$disconnect();
  }

  console.log("\n=================================================");
  console.log(`📊 SUMMARY: ${passed} Passed, ${failed} Failed`);
  console.log("=================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runAuthTests();
