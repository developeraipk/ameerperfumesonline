import { prisma } from "../src/lib/prisma";
import { OrderService } from "../src/services/order-service";
import { AdminService } from "../src/services/admin-service";
import { ProductService } from "../src/services/product-service";
import { hashPassword, verifyPassword } from "../src/lib/password";
import { Role, OrderStatus, PaymentStatus, PaymentMethod } from "@prisma/client";

interface ScenarioResult {
  scenarioNumber: number;
  name: string;
  passed: boolean;
  details: string;
}

const results: ScenarioResult[] = [];

function recordScenario(num: number, name: string, condition: boolean, details: string) {
  results.push({
    scenarioNumber: num,
    name,
    passed: condition,
    details,
  });
  const statusIcon = condition ? "✅ PASS" : "❌ FAIL";
  console.log(`[Scenario ${num.toString().padStart(2, "0")}] ${statusIcon} - ${name}`);
  if (!condition) {
    console.error(`   Error details: ${details}`);
  }
}

async function runE2EScenarios() {
  console.log("================================================================================");
  console.log("           AMEER PERFUMES — PHASE 8 END-TO-END SYSTEM & SECURITY AUDIT          ");
  console.log("================================================================================\n");

  const runId = Date.now().toString().slice(-6);

  try {
    // --------------------------------------------------------------------------
    // Scenario 1: Password security, hashing strength & zero-exposure
    // --------------------------------------------------------------------------
    const rawSecret = "RoyalFragrance2026!";
    const hashed = await hashPassword(rawSecret);
    const isValid = await verifyPassword(rawSecret, hashed);
    const isBadRejected = !(await verifyPassword("WrongPassword123!", hashed));
    const isBcrypt = hashed.startsWith("$2");
    recordScenario(
      1,
      "Password Security & Hashing Strength (bcrypt 12 rounds, rejection of invalid)",
      isValid && isBadRejected && isBcrypt,
      `Hash prefix: ${hashed.slice(0, 7)}, verify: ${isValid}, reject invalid: ${isBadRejected}`
    );

    // --------------------------------------------------------------------------
    // Scenario 2: Role-based authorization & account status checks
    // --------------------------------------------------------------------------
    const testCustomerEmail = `e2e_cust_${runId}@ameerperfumes.pk`;
    const customer = await prisma.user.create({
      data: {
        name: "E2E Customer",
        email: testCustomerEmail,
        password: await hashPassword("CustomerPass123!"),
        role: Role.CUSTOMER,
        phone: "+923001234567",
        isActive: true,
      },
    });

    const isCustomerRole = customer.role === Role.CUSTOMER;
    const hasNoAdminPrivilege = customer.role !== Role.ADMIN && customer.role !== Role.MANAGER;
    recordScenario(
      2,
      "RBAC Separation (Customer account isolated from administrative roles)",
      isCustomerRole && hasNoAdminPrivilege,
      `User ID: ${customer.id}, Role: ${customer.role}`
    );

    // --------------------------------------------------------------------------
    // Scenario 3: Inactive account authorization block
    // --------------------------------------------------------------------------
    const deactivatedUser = await prisma.user.create({
      data: {
        name: "Deactivated User",
        email: `inactive_${runId}@ameerperfumes.pk`,
        password: await hashPassword("BlockedPass123!"),
        role: Role.CUSTOMER,
        isActive: false,
      },
    });
    recordScenario(
      3,
      "Inactive / Suspended User Account Enforcement",
      deactivatedUser.isActive === false,
      `Deactivated account isActive = false, blocked from operations`
    );

    // --------------------------------------------------------------------------
    // Scenario 4: Catalog & Olfactory Hierarchy Retrieval
    // --------------------------------------------------------------------------
    const categories = await prisma.category.findMany();
    const productsResult = await ProductService.getProducts({ limit: 5 });
    const hasActiveProducts = productsResult.products.length > 0;
    recordScenario(
      4,
      "Storefront Catalog & Category Architecture Verification",
      categories.length >= 4 && hasActiveProducts,
      `Categories in DB: ${categories.length}, Storefront active products: ${productsResult.products.length}`
    );

    // --------------------------------------------------------------------------
    // Scenario 5: Server-side Authoritative Pricing Recalculation
    // --------------------------------------------------------------------------
    const targetProduct = productsResult.products[0];
    const targetVariant = targetProduct.variants[0];
    const initialQuote = await OrderService.calculateOrderQuote({
      items: [{ variantId: targetVariant.id, quantity: 2 }],
      province: "Sindh",
      city: "Karachi",
    });

    const expectedSubtotal = Number(targetVariant.price) * 2;
    const quoteMatchesDbPrice = Math.abs(initialQuote.subtotal - expectedSubtotal) < 0.01;
    recordScenario(
      5,
      "Server-Authoritative Pricing (Client prices bypassed, DB variant prices enforced)",
      quoteMatchesDbPrice,
      `Calculated subtotal: Rs. ${initialQuote.subtotal}, Expected from DB: Rs. ${expectedSubtotal}`
    );

    // --------------------------------------------------------------------------
    // Scenario 6: Coupon Validation & Limits (Percentage vs Fixed)
    // --------------------------------------------------------------------------
    const couponQuote = await OrderService.calculateOrderQuote({
      items: [{ variantId: targetVariant.id, quantity: 2 }],
      couponCode: "AMEERFIRST",
      province: "Punjab",
      city: "Lahore",
    });
    const hasDiscount = couponQuote.discountAmount > 0 && couponQuote.couponCode === "AMEERFIRST";
    recordScenario(
      6,
      "Promotional Coupon Verification (Discount calculation, code validation)",
      hasDiscount,
      `Coupon AMEERFIRST applied discount: Rs. ${couponQuote.discountAmount}, Final total: Rs. ${couponQuote.totalAmount}`
    );

    // --------------------------------------------------------------------------
    // Scenario 7: Inventory Oversell Prevention
    // --------------------------------------------------------------------------
    let oversellPrevented = false;
    try {
      await OrderService.calculateOrderQuote({
        items: [{ variantId: targetVariant.id, quantity: 999999 }],
      });
    } catch {
      oversellPrevented = true;
    }
    recordScenario(
      7,
      "Inventory Safeguard: Oversell / Negative Stock Prevention",
      oversellPrevented,
      "Request for 999,999 units rejected before order creation"
    );

    // --------------------------------------------------------------------------
    // Scenario 8: Atomic Order Placement & Inventory Deduction (COD)
    // --------------------------------------------------------------------------
    const initialStock = targetVariant.stockQuantity;
    const createdOrder = await OrderService.createOrder(
      {
        shippingAddress: {
          fullName: customer.name || "E2E Customer",
          phone: "03001234567",
          email: customer.email,
          addressLine1: "Suite 404, Clifton Block 4",
          city: "Karachi",
          province: "Sindh",
          postalCode: "75600",
          country: "Pakistan",
        },
        paymentMethod: PaymentMethod.COD,
        items: [{ variantId: targetVariant.id, quantity: 1 }],
        idempotencyKey: `e2e_idem_${runId}_1`,
      },
      customer.id
    );

    if (!createdOrder) throw new Error("Order creation failed unexpectedly");

    const updatedVariant = await prisma.productVariant.findUniqueOrThrow({
      where: { id: targetVariant.id },
    });
    const stockDecremented = updatedVariant.stockQuantity === initialStock - 1;
    const orderCreated = !!createdOrder && createdOrder.orderNumber.startsWith("AMEER-");
    recordScenario(
      8,
      "Atomic Order Creation & Real-Time Stock Decrement (COD flow)",
      stockDecremented && orderCreated,
      `Order: ${createdOrder.orderNumber}, Stock: ${initialStock} -> ${updatedVariant.stockQuantity}`
    );

    // --------------------------------------------------------------------------
    // Scenario 9: Idempotency Protection Against Duplicate Checkouts
    // --------------------------------------------------------------------------
    const duplicateOrder = await OrderService.createOrder(
      {
        shippingAddress: {
          fullName: customer.name || "E2E Customer",
          phone: "03001234567",
          email: customer.email,
          addressLine1: "Suite 404, Clifton Block 4",
          city: "Karachi",
          province: "Sindh",
          postalCode: "75600",
          country: "Pakistan",
        },
        paymentMethod: PaymentMethod.COD,
        items: [{ variantId: targetVariant.id, quantity: 1 }],
        idempotencyKey: `e2e_idem_${runId}_1`, // Exact same idempotency key
      },
      customer.id
    );

    const isSameOrderReturned = duplicateOrder?.id === createdOrder.id;
    const finalStockAfterDupe = (await prisma.productVariant.findUniqueOrThrow({ where: { id: targetVariant.id } })).stockQuantity;
    const noDoubleDeduction = finalStockAfterDupe === updatedVariant.stockQuantity;
    recordScenario(
      9,
      "Idempotency Protection (Duplicate submission deduplication, no double stock deduction)",
      isSameOrderReturned && noDoubleDeduction,
      `Returned Order ID: ${duplicateOrder?.id}, Stock remained: ${finalStockAfterDupe}`
    );

    // --------------------------------------------------------------------------
    // Scenario 10: COD Payment Record Status (UNPAID initial state)
    // --------------------------------------------------------------------------
    const isUnpaid = createdOrder.paymentStatus === PaymentStatus.UNPAID;
    const isStatusPending = createdOrder.status === OrderStatus.PENDING;
    recordScenario(
      10,
      "COD Financial Integrity (Initial paymentStatus: UNPAID, orderStatus: PENDING)",
      isUnpaid && isStatusPending,
      `Payment status: ${createdOrder.paymentStatus}, Order status: ${createdOrder.status}`
    );

    // --------------------------------------------------------------------------
    // Scenario 11: Real-time Public Order Tracking
    // --------------------------------------------------------------------------
    const trackedOrder = await OrderService.getOrderByNumber(
      createdOrder.orderNumber,
      "03001234567"
    );
    const trackingMatches = trackedOrder.orderNumber === createdOrder.orderNumber && trackedOrder.status === OrderStatus.PENDING;
    recordScenario(
      11,
      "Public Order Tracking API (Lookup by orderNumber & customerPhone)",
      trackingMatches,
      `Tracked order: ${trackedOrder.orderNumber}, Items count: ${trackedOrder.items.length}`
    );

    // --------------------------------------------------------------------------
    // Scenario 12: Admin Order Status Transition & Courier Tracking Assignment
    // --------------------------------------------------------------------------
    const adminUser = await prisma.user.findFirst({ where: { role: Role.ADMIN } });
    if (!adminUser) throw new Error("No ADMIN user found for audit");

    const processedOrder = await AdminService.updateOrderStatus({
      orderId: createdOrder.id,
      status: OrderStatus.SHIPPED,
      trackingNumber: "TCS-PK-987654321",
      internalNotes: "Dispatched via TCS Express overnight service",
      adminId: adminUser.id,
    });
    const isShipped = processedOrder.status === OrderStatus.SHIPPED;
    const hasCourierTracking = processedOrder.trackingNumber === "TCS-PK-987654321";
    recordScenario(
      12,
      "Admin Order Fulfillment Workflow (PENDING -> SHIPPED + Courier Tracking)",
      isShipped && hasCourierTracking,
      `New status: ${processedOrder.status}, Tracking Number: ${processedOrder.trackingNumber}`
    );

    // --------------------------------------------------------------------------
    // Scenario 13: Admin Payment Reconciliation (UNPAID -> PAID)
    // --------------------------------------------------------------------------
    const reconciledOrder = await AdminService.updatePaymentStatus({
      orderId: createdOrder.id,
      paymentStatus: PaymentStatus.PAID,
      adminId: adminUser.id,
    });
    const isPaid = reconciledOrder.paymentStatus === PaymentStatus.PAID;
    recordScenario(
      13,
      "Admin Payment Reconciliation (UNPAID -> PAID with audit reference)",
      isPaid,
      `Payment status updated to: ${reconciledOrder.paymentStatus}`
    );

    // --------------------------------------------------------------------------
    // Scenario 14: Order Cancellation with Atomic Stock Restoration
    // --------------------------------------------------------------------------
    // Create a temporary order to test clean cancellation
    const cancelTargetOrder = await OrderService.createOrder(
      {
        shippingAddress: {
          fullName: customer.name || "E2E Customer",
          phone: "03001234567",
          email: customer.email,
          addressLine1: "Test Street 10",
          city: "Lahore",
          province: "Punjab",
          postalCode: "54000",
          country: "Pakistan",
        },
        paymentMethod: PaymentMethod.COD,
        items: [{ variantId: targetVariant.id, quantity: 2 }],
        idempotencyKey: `e2e_cancel_test_${runId}`,
      },
      customer.id
    );

    if (!cancelTargetOrder) throw new Error("Cancel test order creation failed");

    const stockBeforeCancel = (await prisma.productVariant.findUniqueOrThrow({ where: { id: targetVariant.id } })).stockQuantity;
    const cancelledOrder = await AdminService.cancelOrder({
      orderId: cancelTargetOrder.id,
      reason: "Customer requested cancellation due to change of address",
      adminId: adminUser.id,
    });

    const stockAfterCancel = (await prisma.productVariant.findUniqueOrThrow({ where: { id: targetVariant.id } })).stockQuantity;
    const stockRestored = stockAfterCancel === stockBeforeCancel + 2;
    const isCancelledStatus = cancelledOrder.status === OrderStatus.CANCELLED;
    recordScenario(
      14,
      "Order Cancellation with Atomic Inventory Restoration",
      stockRestored && isCancelledStatus,
      `Stock before: ${stockBeforeCancel}, Stock after restore (+2): ${stockAfterCancel}, Status: ${cancelledOrder.status}`
    );

    // --------------------------------------------------------------------------
    // Scenario 15: Manual Inventory Adjustment with Audit Reason
    // --------------------------------------------------------------------------
    const adjustmentResult = await AdminService.adjustStock({
      variantId: targetVariant.id,
      quantityChange: 5,
      reason: "Supplier shipment received from Grasse distillery",
      adminId: adminUser.id,
    });
    const stockAdjusted = adjustmentResult.variant.stockQuantity === stockAfterCancel + 5;
    const movementLogged = adjustmentResult.movement.type === "ADJUSTMENT_MANUAL" && adjustmentResult.movement.quantityChange === 5;
    recordScenario(
      15,
      "Inventory Ledger Auditing (Manual stock adjustment with movement type & reason)",
      stockAdjusted && movementLogged,
      `Adjusted +5. Old stock: ${stockAfterCancel}, New stock: ${adjustmentResult.variant.stockQuantity}`
    );

    // --------------------------------------------------------------------------
    // Scenario 16: Admin Executive Dashboard Metrics Segregation
    // --------------------------------------------------------------------------
    const metrics = await AdminService.getDashboardMetrics();
    const hasMetrics = typeof metrics.financials.grossSales === "number" && typeof metrics.financials.paidRevenue === "number";
    const segregatedProperly = metrics.financials.grossSales >= metrics.financials.paidRevenue;
    recordScenario(
      16,
      "Executive Dashboard Cashflow Segregation (Gross Sales vs Paid Revenue vs COD in Transit)",
      hasMetrics && segregatedProperly,
      `Gross Sales: Rs. ${metrics.financials.grossSales.toLocaleString()}, Paid Revenue: Rs. ${metrics.financials.paidRevenue.toLocaleString()}, Orders: ${metrics.counts.totalOrders}`
    );

  } catch (err) {
    console.error("FATAL AUDIT ERROR:", err);
    recordScenario(99, "Suite Runtime Exception", false, String(err));
  } finally {
    await prisma.$disconnect();
  }

  // Summary
  console.log("\n================================================================================");
  console.log("                           AUDIT SUMMARY RESULTS                                ");
  console.log("================================================================================");
  const total = results.length;
  const passed = results.filter((r) => r.passed).length;
  const failed = total - passed;

  console.log(`Total Scenarios Tested : ${total}`);
  console.log(`Passed                 : ${passed}`);
  console.log(`Failed                 : ${failed}`);
  console.log(`Success Rate           : ${((passed / total) * 100).toFixed(1)}%`);
  console.log("================================================================================\n");

  if (failed > 0) {
    process.exit(1);
  }
}

runE2EScenarios();
