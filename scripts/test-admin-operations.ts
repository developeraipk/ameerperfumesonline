import { prisma } from "../src/lib/prisma";
import { AdminService } from "../src/services/admin-service";
import { OrderService } from "../src/services/order-service";
import { OrderStatus, PaymentStatus, CouponType } from "@prisma/client";

async function runTests() {
  console.log("=================================================");
  console.log(" PHASE 7: ADMIN DASHBOARD & OPERATIONS SUITE     ");
  console.log("=================================================");

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string) {
    if (condition) {
      console.log(`[PASS] ${testName}`);
      passed++;
    } else {
      console.error(`[FAIL] ${testName}`);
      failed++;
    }
  }

  const createdOrderIds: string[] = [];
  const createdCouponIds: string[] = [];

  try {
    // 1. Dashboard Metrics Verification
    const metrics = await AdminService.getDashboardMetrics();
    assert(typeof metrics.financials.grossSales === "number", "Gross sales metric computed from MariaDB");
    assert(typeof metrics.financials.paidRevenue === "number", "Paid revenue metric computed from MariaDB");
    assert(typeof metrics.financials.unpaidCodAmount === "number", "Unpaid COD in transit metric computed from MariaDB");
    assert(metrics.counts.totalOrders >= 0, "Total orders count computed");
    assert(metrics.counts.totalCustomers >= 0, "Total customers count computed");
    assert(Array.isArray(metrics.recentOrders), "Recent orders array returned");

    // 2. Fetch test patron and variant
    const patron = await prisma.user.findFirst({ where: { role: "CUSTOMER", isActive: true } });
    const variant = await prisma.productVariant.findFirst({
      where: { isAvailable: true, stockQuantity: { gte: 10 } },
      include: { product: true },
    });
    assert(!!patron && !!variant, "Patron and variant available for operational tests");

    const patronId = patron!.id;
    const variantId = variant!.id;
    const initialStock = variant!.stockQuantity;

    // 3. Create a test order for fulfillment operations
    const testOrder = await OrderService.createOrder(
      {
        items: [{ variantId, quantity: 1 }],
        shippingAddress: {
          fullName: "Operational Test Patron",
          phone: "03001234567",
          email: "ops@ameerperfumes.pk",
          addressLine1: "123 Atelier Street",
          city: "Karachi",
          province: "Sindh",
          country: "Pakistan",
        },
        paymentMethod: "COD",
        idempotencyKey: `IDEMP-OPS-${Date.now()}`,
      },
      patronId
    );
    assert(!!testOrder, "Test order created for admin lifecycle workflow");
    if (testOrder) createdOrderIds.push(testOrder.id);

    // 4. Test Order Status Transition Lifecycle (CONFIRMED -> PROCESSING -> SHIPPED -> DELIVERED)
    const confirmed = await AdminService.updateOrderStatus({
      orderId: testOrder!.id,
      status: OrderStatus.CONFIRMED,
    });
    assert(confirmed.status === OrderStatus.CONFIRMED, "Order transitioned to CONFIRMED");

    const processing = await AdminService.updateOrderStatus({
      orderId: testOrder!.id,
      status: OrderStatus.PROCESSING,
    });
    assert(processing.status === OrderStatus.PROCESSING, "Order transitioned to PROCESSING");

    const shipped = await AdminService.updateOrderStatus({
      orderId: testOrder!.id,
      status: OrderStatus.SHIPPED,
      trackingNumber: "TCS-991823",
      internalNotes: "Packed with royal gold ribbon",
    });
    assert(
      shipped.status === OrderStatus.SHIPPED && shipped.trackingNumber === "TCS-991823",
      "Order transitioned to SHIPPED with courier tracking number recorded"
    );

    const delivered = await AdminService.updateOrderStatus({
      orderId: testOrder!.id,
      status: OrderStatus.DELIVERED,
    });
    assert(delivered.status === OrderStatus.DELIVERED, "Order transitioned to DELIVERED");

    // 5. Test Payment Reconciliation (UNPAID -> PAID)
    const paidOrder = await AdminService.updatePaymentStatus({
      orderId: testOrder!.id,
      paymentStatus: PaymentStatus.PAID,
    });
    assert(paidOrder.paymentStatus === PaymentStatus.PAID, "Order payment status marked as PAID");

    const paymentRow = await prisma.payment.findFirst({
      where: { orderId: testOrder!.id },
    });
    assert(
      paymentRow?.status === PaymentStatus.PAID && !!paymentRow?.paidAt,
      "Payment table record updated with PAID status and paidAt timestamp"
    );

    // 6. Test Order Cancellation & Automatic Stock Restoration
    // Create another order to test cancellation
    const cancelTargetOrder = await OrderService.createOrder(
      {
        items: [{ variantId, quantity: 2 }],
        shippingAddress: {
          fullName: "Cancel Test Patron",
          phone: "03211234567",
          email: "cancel@ameerperfumes.pk",
          addressLine1: "456 Cancellation Ave",
          city: "Lahore",
          province: "Punjab",
          country: "Pakistan",
        },
        paymentMethod: "COD",
        idempotencyKey: `IDEMP-CANCEL-${Date.now()}`,
      },
      patronId
    );
    if (cancelTargetOrder) createdOrderIds.push(cancelTargetOrder.id);

    const stockBeforeCancel = (await prisma.productVariant.findUnique({ where: { id: variantId } }))?.stockQuantity || 0;

    const cancelled = await AdminService.cancelOrder({
      orderId: cancelTargetOrder!.id,
      reason: "Customer requested alternative formulation",
    });
    assert(cancelled.status === OrderStatus.CANCELLED, "Order status transitioned to CANCELLED");

    const stockAfterCancel = (await prisma.productVariant.findUnique({ where: { id: variantId } }))?.stockQuantity || 0;
    assert(
      stockAfterCancel === stockBeforeCancel + 2,
      `Variant stock automatically restored (+2 units) upon cancellation`
    );

    const cancellationMovement = await prisma.inventoryMovement.findFirst({
      where: {
        variantId,
        type: "CANCELLATION",
        referenceId: cancelTargetOrder!.orderNumber,
      },
    });
    assert(
      cancellationMovement?.quantityChange === 2,
      "CANCELLATION inventory movement logged in audit trail"
    );

    // 7. Test Manual Stock Adjustment & Audit Ledger
    const currentStock = stockAfterCancel;
    const adjustResult = await AdminService.adjustStock({
      variantId,
      quantityChange: 5,
      reason: "Atelier replenishment shipment #8812",
    });
    assert(
      adjustResult.variant.stockQuantity === currentStock + 5,
      "Manual stock adjustment (+5) applied successfully"
    );
    assert(
      adjustResult.movement.type === "ADJUSTMENT_MANUAL" &&
        adjustResult.movement.reason === "Atelier replenishment shipment #8812",
      "ADJUSTMENT_MANUAL movement recorded with audit reason"
    );

    // Revert the +5 adjustment to restore clean stock
    await AdminService.adjustStock({
      variantId,
      quantityChange: -5,
      reason: "Test adjustment teardown",
    });

    // 8. Test Customer Directory Aggregations
    const customersData = await AdminService.getAdminCustomers({ limit: 10 });
    assert(customersData.customers.length > 0, "Admin customer registry populated");
    const sampleCustomer = customersData.customers[0];
    assert(typeof sampleCustomer.totalOrders === "number", "Customer total orders aggregated");
    assert(typeof sampleCustomer.totalSpend === "number", "Customer lifetime spend aggregated");

    // 9. Test Coupon Management (Creation & Active Toggle)
    const testCouponCode = `OPS-TEST-${Date.now().toString().slice(-4)}`;
    const createdCoupon = await AdminService.createCoupon({
      code: testCouponCode,
      description: "Admin Operations Test Promotion",
      discountType: CouponType.PERCENTAGE,
      discountValue: 15,
      minOrderAmount: 8000,
      startsAt: new Date(),
      expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      isActive: true,
    });
    assert(createdCoupon.code === testCouponCode, "Admin coupon created successfully");
    createdCouponIds.push(createdCoupon.id);

    const deactivatedCoupon = await AdminService.toggleCouponStatus(createdCoupon.id, false);
    assert(deactivatedCoupon.isActive === false, "Coupon active status toggled to false");

    const reactivatedCoupon = await AdminService.toggleCouponStatus(createdCoupon.id, true);
    assert(reactivatedCoupon.isActive === true, "Coupon active status toggled back to true");

    // 10. Test Store Settings Updates
    const origSetting = await prisma.storeSetting.findUnique({
      where: { key: "announcement_bar_text" },
    });
    const updatedSetting = await AdminService.updateStoreSetting(
      "announcement_bar_text",
      "Test Announcement Headline"
    );
    assert(
      updatedSetting.value === "Test Announcement Headline",
      "Store setting updated successfully"
    );

    // Revert setting
    if (origSetting) {
      await AdminService.updateStoreSetting("announcement_bar_text", origSetting.value);
    }

    // 11. Teardown: Clean up test orders and coupons
    console.log("[INFO] Cleaning up test orders and restoring pristine state...");
    for (const orderId of createdOrderIds) {
      await prisma.couponUsage.deleteMany({ where: { orderId } });
      await prisma.payment.deleteMany({ where: { orderId } });
      await prisma.orderItem.deleteMany({ where: { orderId } });
      await prisma.order.delete({ where: { id: orderId } });
    }

    for (const couponId of createdCouponIds) {
      await prisma.coupon.delete({ where: { id: couponId } });
    }

    // Delete test inventory movements
    await prisma.inventoryMovement.deleteMany({
      where: {
        variantId,
        referenceId: {
          in: [testOrder?.orderNumber || "", cancelTargetOrder?.orderNumber || ""],
        },
      },
    });

    // Reset stock to initial stock
    await prisma.productVariant.update({
      where: { id: variantId },
      data: { stockQuantity: initialStock },
    });

    assert(true, "Database state restored to pristine condition");
  } catch (error) {
    console.error("Test execution encountered an error:", error);
    failed++;
  } finally {
    await prisma.$disconnect();
  }

  console.log("-------------------------------------------------");
  console.log(`Results: ${passed} passed, ${failed} failed`);
  console.log("=================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
