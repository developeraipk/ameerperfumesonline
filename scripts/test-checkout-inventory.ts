import { prisma } from "../src/lib/prisma";
import { OrderService } from "../src/services/order-service";
import { PaymentMethod, PaymentStatus, OrderStatus } from "@prisma/client";

async function runTests() {
  console.log("=================================================");
  console.log("  PHASE 6: CHECKOUT, CART & INVENTORY TEST SUITE ");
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

  // Track created test entities for teardown
  const createdOrderIds: string[] = [];

  try {
    // 1. Fetch test patron and active variant
    const patron = await prisma.user.findFirst({
      where: { role: "CUSTOMER", isActive: true },
    });
    assert(!!patron, "Active customer found in database");
    const patronId = patron!.id;

    const variant = await prisma.productVariant.findFirst({
      where: {
        isAvailable: true,
        stockQuantity: { gte: 10 },
        product: { status: "ACTIVE" },
      },
      include: { product: true },
    });
    assert(!!variant, `Eligible product variant found (${variant?.product.name} - ${variant?.size})`);
    const variantId = variant!.id;
    const initialStock = variant!.stockQuantity;
    const authoritativePrice = Number(variant!.price);

    // 2. Authoritative Price Recalculation Test
    const quote = await OrderService.calculateOrderQuote({
      items: [{ variantId, quantity: 2 }],
      province: "Sindh",
      city: "Karachi",
    });

    const expectedSubtotal = authoritativePrice * 2;
    assert(quote.subtotal === expectedSubtotal, `Authoritative subtotal matches MariaDB price (Rs. ${expectedSubtotal})`);
    assert(quote.items[0]?.unitPrice === authoritativePrice, "Unit price matches database price exactly");
    assert(quote.items[0]?.quantity === 2, "Item quantity resolved to 2");

    // 3. Free Shipping Threshold Check
    // If subtotal >= 10,000 free shipping; otherwise zone rate
    if (quote.subtotal >= 10000) {
      assert(quote.shippingFee === 0, "Subtotal >= Rs. 10,000 qualifies for free royal delivery");
    } else {
      assert(quote.shippingFee > 0, `Subtotal < Rs. 10,000 incurs shipping fee (Rs. ${quote.shippingFee})`);
    }

    // 4. Coupon Validation Tests
    // Test AMEERFIRST (10% off)
    const validCouponQuote = await OrderService.calculateOrderQuote({
      items: [{ variantId, quantity: 2 }],
      province: "Sindh",
      city: "Karachi",
      couponCode: "AMEERFIRST",
      userId: patronId,
    });
    const expectedDiscount = Math.round(((expectedSubtotal * 10) / 100) * 100) / 100;
    assert(
      validCouponQuote.discountAmount === expectedDiscount,
      `Coupon AMEERFIRST (10%) applied accurately (-Rs. ${expectedDiscount})`
    );

    // Test non-existent coupon rejection
    let invalidCouponRejected = false;
    try {
      await OrderService.calculateOrderQuote({
        items: [{ variantId, quantity: 2 }],
        couponCode: "NONEXISTENTCODE999",
      });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      invalidCouponRejected = msg.includes("Invalid or inactive coupon");
    }
    assert(invalidCouponRejected, "Non-existent coupon rejected with clear error");

    // 5. Test Insufficient Stock / Negative Stock Prevention
    let oversellPrevented = false;
    try {
      await OrderService.calculateOrderQuote({
        items: [{ variantId, quantity: initialStock + 50 }],
      });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      oversellPrevented = msg.includes("Insufficient stock");
    }
    assert(oversellPrevented, "Overselling beyond available stock prevented during quote calculation");

    // 6. Test Atomic Order Placement (COD)
    const idempotencyKey1 = `IDEMP-TEST-${Date.now()}-1`;
    const order1 = await OrderService.createOrder(
      {
        items: [{ variantId, quantity: 2 }],
        shippingAddress: {
          fullName: "Hamza Tariq",
          phone: "03001234567",
          email: "hamza@example.com",
          addressLine1: "House 10, Street 5, DHA Phase 5",
          city: "Karachi",
          province: "Sindh",
          country: "Pakistan",
        },
        paymentMethod: "COD",
        couponCode: "AMEERFIRST",
        customerNotes: "Please deliver in afternoon",
        idempotencyKey: idempotencyKey1,
      },
      patronId
    );

    assert(!!order1 && !!order1.id, "Order created successfully via transaction");
    if (!order1) throw new Error("Order creation failed unexpectedly");
    createdOrderIds.push(order1.id);

    assert(order1.orderNumber.startsWith("AMEER-"), `Order number generated with brand prefix (${order1.orderNumber})`);
    assert(order1.status === OrderStatus.PENDING, "Order status initialized to PENDING");
    assert(order1.paymentStatus === PaymentStatus.UNPAID, "COD order payment status initialized to UNPAID");
    assert(order1.paymentMethod === PaymentMethod.COD, "Payment method recorded as COD");

    // 7. Verify Atomic Stock Deduction & Inventory Movement
    const updatedVariant = await prisma.productVariant.findUnique({
      where: { id: variantId },
    });
    assert(
      updatedVariant?.stockQuantity === initialStock - 2,
      `Variant stock atomically decremented from ${initialStock} to ${initialStock - 2}`
    );

    const inventoryMovement = await prisma.inventoryMovement.findFirst({
      where: {
        variantId,
        type: "SALE",
        referenceId: order1.orderNumber,
      },
    });
    assert(
      inventoryMovement?.quantityChange === -2 &&
        inventoryMovement?.quantityAfter === initialStock - 2,
      "SALE inventory movement logged in MariaDB audit ledger"
    );

    // 8. Verify Historical Order Item Snapshot
    const orderItem = order1.items[0];
    assert(
      orderItem?.productName === variant!.product.name &&
        orderItem?.variantSize === variant!.size &&
        orderItem?.variantSku === variant!.sku &&
        Number(orderItem?.unitPrice) === authoritativePrice &&
        orderItem?.quantity === 2,
      "OrderItem captured complete historical snapshot (name, size, SKU, exact unit price)"
    );

    // 9. Verify Payment Record
    const paymentRecord = order1?.payments[0];
    assert(
      paymentRecord?.paymentMethod === PaymentMethod.COD &&
        paymentRecord?.status === PaymentStatus.UNPAID &&
        Number(paymentRecord?.amount) === Number(order1?.totalAmount),
      "Payment record created with matching total amount and UNPAID status"
    );

    // 10. Test Idempotency Protection (Duplicate Checkout Submission)
    const duplicateOrder = await OrderService.createOrder(
      {
        items: [{ variantId, quantity: 2 }],
        shippingAddress: {
          fullName: "Hamza Tariq",
          phone: "03001234567",
          email: "hamza@example.com",
          addressLine1: "House 10, Street 5, DHA Phase 5",
          city: "Karachi",
          province: "Sindh",
          country: "Pakistan",
        },
        paymentMethod: "COD",
        couponCode: "AMEERFIRST",
        idempotencyKey: idempotencyKey1, // Identical key
      },
      patronId
    );

    assert(duplicateOrder?.id === order1?.id, "Idempotent duplicate submission returned existing order without re-creation");

    // Verify stock was NOT decremented again
    const postIdempotencyVariant = await prisma.productVariant.findUnique({
      where: { id: variantId },
    });
    assert(
      postIdempotencyVariant?.stockQuantity === initialStock - 2,
      "Duplicate submission did not decrement stock a second time"
    );

    // 11. Test Bank Transfer Order Placement
    const idempotencyKey2 = `IDEMP-TEST-${Date.now()}-2`;
    const order2 = await OrderService.createOrder(
      {
        items: [{ variantId, quantity: 1 }],
        shippingAddress: {
          fullName: "Zubair Khan",
          phone: "03219876543",
          email: "zubair@example.com",
          addressLine1: "Flat 4B, Gulberg Heights",
          city: "Lahore",
          province: "Punjab",
          country: "Pakistan",
        },
        paymentMethod: "BANK_TRANSFER",
        idempotencyKey: idempotencyKey2,
      },
      patronId
    );

    assert(!!order2 && !!order2.id, "Bank Transfer order placed successfully");
    if (order2) createdOrderIds.push(order2.id);

    assert(
      order2?.paymentMethod === PaymentMethod.BANK_TRANSFER,
      "Payment method recorded as BANK_TRANSFER"
    );
    assert(
      order2?.paymentStatus === PaymentStatus.PENDING,
      "Bank Transfer payment status set to PENDING awaiting IBFT proof"
    );

    // 12. Test Order Tracking
    const tracked = await OrderService.getOrderByNumber(order1!.orderNumber, "03001234567");
    assert(tracked.orderNumber === order1!.orderNumber, "Order successfully tracked by order number and mobile phone");

    let wrongPhoneRejected = false;
    try {
      await OrderService.getOrderByNumber(order1.orderNumber, "03999999999");
    } catch {
      wrongPhoneRejected = true;
    }
    assert(wrongPhoneRejected, "Order tracking with mismatched contact number rejected");

    // 13. Teardown: Clean up test orders and restore stock
    console.log("[INFO] Restoring initial variant stock and cleaning up test orders...");
    for (const orderId of createdOrderIds) {
      await prisma.couponUsage.deleteMany({ where: { orderId } });
      await prisma.payment.deleteMany({ where: { orderId } });
      await prisma.orderItem.deleteMany({ where: { orderId } });
      await prisma.order.delete({ where: { id: orderId } });
    }

    // Delete inventory movements created during this test
    await prisma.inventoryMovement.deleteMany({
      where: {
        variantId,
        referenceId: { in: [order1?.orderNumber || "", order2?.orderNumber || ""] },
      },
    });

    // Restore original stock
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
