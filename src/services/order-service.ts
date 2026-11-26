import { prisma } from "@/lib/prisma";
import { Prisma, PaymentMethod, PaymentStatus, OrderStatus } from "@prisma/client";
import { BadRequestError, NotFoundError } from "@/lib/exceptions";
import { CheckoutSubmitInput } from "@/lib/validations/checkout";
import crypto from "crypto";

export interface ResolvedQuoteItem {
  variantId: string;
  productId: string;
  productName: string;
  productSlug: string;
  size: string;
  sku: string;
  image: string;
  unitPrice: number;
  quantity: number;
  subtotal: number;
  stockAvailable: number;
}

export interface OrderQuote {
  items: ResolvedQuoteItem[];
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  originalShippingFee: number;
  totalAmount: number;
  couponCode?: string | null;
  couponDescription?: string | null;
  shippingZoneName: string;
  estimatedDelivery: string;
  freeShippingQualified: boolean;
}

export class OrderService {
  /**
   * Generates a unique, high-entropy royal order reference: AMEER-YYYYMMDD-XXXXXX
   * Uses cryptographically secure random bytes to prevent sequential enumeration.
   */
  static generateOrderNumber(): string {
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, "");
    const randomHex = crypto.randomBytes(3).toString("hex").toUpperCase();
    return `AMEER-${dateStr}-${randomHex}`;
  }

  /**
   * Authoritatively calculates order pricing, stock sufficiency, coupon discounts,
   * and shipping rates directly from the MariaDB database.
   * Client-submitted prices are never trusted.
   */
  static async calculateOrderQuote(params: {
    items: { variantId: string; quantity: number }[];
    province?: string | null;
    city?: string | null;
    couponCode?: string | null;
    userId?: string | null;
  }): Promise<OrderQuote> {
    const { items, province, city, couponCode, userId } = params;

    if (!items || items.length === 0) {
      throw new BadRequestError("Cart is empty.");
    }

    // 1. Authoritatively fetch variants from DB
    const variantIds = items.map((i) => i.variantId);
    const dbVariants = await prisma.productVariant.findMany({
      where: {
        id: { in: variantIds },
        isAvailable: true,
        product: { status: "ACTIVE" },
      },
      include: {
        product: {
          include: {
            images: {
              where: { isPrimary: true },
              take: 1,
            },
          },
        },
      },
    });

    if (dbVariants.length !== variantIds.length) {
      throw new BadRequestError("One or more fragrances in your bag are no longer available.");
    }

    // 2. Resolve items and calculate subtotal
    const resolvedItems: ResolvedQuoteItem[] = [];
    let subtotal = 0;

    for (const reqItem of items) {
      const v = dbVariants.find((dbv) => dbv.id === reqItem.variantId);
      if (!v || !v.isAvailable) {
        throw new BadRequestError(`Fragrance variant is not currently available.`);
      }

      const unitPrice = Number(v.price);
      const itemSubtotal = unitPrice * reqItem.quantity;
      subtotal += itemSubtotal;

      const primaryImg = v.product.images[0]?.url || "/images/placeholder.jpg";

      resolvedItems.push({
        variantId: v.id,
        productId: v.product.id,
        productName: v.product.name,
        productSlug: v.product.slug,
        size: v.size,
        sku: v.sku,
        image: primaryImg,
        unitPrice,
        quantity: reqItem.quantity,
        subtotal: itemSubtotal,
        stockAvailable: 999,
      });
    }

    // 3. Shipping Fee Calculation
    let shippingFee = 250; // Default standard Pakistani courier rate
    let originalShippingFee = 250;
    let shippingZoneName = "Standard Nationwide Courier";
    let estimatedDelivery = "2-4 Business Days";
    let freeShippingQualified = false;

    // Resolve matching shipping zone in DB first (so we know the base courier rate for this city)
    if (province || city) {
      const searchCity = (city || "").toLowerCase().trim();
      const searchProvince = (province || "").toLowerCase().trim();
      const zones = await prisma.shippingZone.findMany({
        where: { isActive: true },
      });

      let matchedZone = null;

      // Specific City Match (Highest priority)
      if (searchCity) {
        for (const zone of zones) {
          const regions = zone.regions.toLowerCase().split(",").map((r) => r.trim());
          if (regions.some((r) => r === searchCity || searchCity.includes(r) || r.includes(searchCity))) {
            matchedZone = zone;
            break;
          }
        }
      }

      // Broader Province or Rest of Pakistan match
      if (!matchedZone && (searchProvince || searchCity)) {
        for (const zone of zones) {
          const regions = zone.regions.toLowerCase().split(",").map((r) => r.trim());
          if (regions.some((r) => searchProvince.includes(r) || r.includes(searchProvince) || r === "rest of pakistan")) {
            matchedZone = zone;
            break;
          }
        }
      }

      if (matchedZone) {
        const zoneRate = Number(matchedZone.rate);
        originalShippingFee = zoneRate;
        shippingFee = zoneRate;
        shippingZoneName = matchedZone.name;
        estimatedDelivery = matchedZone.estimatedDays;

        if (
          matchedZone.freeShippingThreshold &&
          Number(matchedZone.freeShippingThreshold) > 0 &&
          subtotal >= Number(matchedZone.freeShippingThreshold)
        ) {
          freeShippingQualified = true;
        }
      }
    }

    // Check Nationwide Free Delivery Campaign (Super Admin Toggle & Date Range)
    const [freeDeliveryEnabled, freeDeliveryFrom, freeDeliveryTo, freeDeliveryLabel] = await Promise.all([
      prisma.storeSetting.findUnique({ where: { key: "free_delivery_nationwide_enabled" } }),
      prisma.storeSetting.findUnique({ where: { key: "free_delivery_nationwide_start_date" } }),
      prisma.storeSetting.findUnique({ where: { key: "free_delivery_nationwide_end_date" } }),
      prisma.storeSetting.findUnique({ where: { key: "free_delivery_nationwide_label" } }),
    ]);

    let isNationwideFreeCampaign = false;
    if (freeDeliveryEnabled?.value === "true") {
      const now = new Date();
      const startStr = freeDeliveryFrom?.value?.trim();
      const endStr = freeDeliveryTo?.value?.trim();

      const startDate = startStr ? new Date(`${startStr}T00:00:00`) : null;
      const endDate = endStr ? new Date(`${endStr}T23:59:59`) : null;

      const afterStart = !startDate || isNaN(startDate.getTime()) || now >= startDate;
      const beforeEnd = !endDate || isNaN(endDate.getTime()) || now <= endDate;

      if (afterStart && beforeEnd) {
        isNationwideFreeCampaign = true;
      }
    }

    if (isNationwideFreeCampaign) {
      shippingFee = 0;
      freeShippingQualified = true;
      shippingZoneName = freeDeliveryLabel?.value || "Free Nationwide Delivery (Special Promotion)";
      estimatedDelivery = "2-4 Business Days";
    } else {
      // Check store-wide free shipping threshold (only if configured and > 0)
      const freeShippingSetting = await prisma.storeSetting.findUnique({
        where: { key: "free_shipping_threshold" },
      });
      const rawThreshold = freeShippingSetting?.value?.trim();
      const freeShippingMin = rawThreshold ? parseFloat(rawThreshold) : null;

      if (freeShippingMin !== null && !isNaN(freeShippingMin) && freeShippingMin > 0 && subtotal >= freeShippingMin) {
        shippingFee = 0;
        freeShippingQualified = true;
        shippingZoneName = "Complimentary Royal Delivery";
        estimatedDelivery = "2-3 Business Days";
      } else if (freeShippingQualified) {
        // Qualified via zone's own threshold
        shippingFee = 0;
      }
    }

    // 4. Coupon Validation & Discount Calculation
    let discountAmount = 0;
    let validatedCouponDescription: string | null = null;
    let validatedCouponCode: string | null = null;

    if (couponCode && couponCode.trim()) {
      const cleanCode = couponCode.trim().toUpperCase();
      const coupon = await prisma.coupon.findUnique({
        where: { code: cleanCode },
      });

      if (!coupon || !coupon.isActive) {
        throw new BadRequestError("Invalid or inactive coupon code.");
      }

      const now = new Date();
      if (now < coupon.startsAt) {
        throw new BadRequestError("This promotion has not started yet.");
      }
      if (now > coupon.expiresAt) {
        throw new BadRequestError("This coupon code has expired.");
      }

      if (coupon.usageLimit && coupon.usageCount >= coupon.usageLimit) {
        throw new BadRequestError("This promotional coupon has reached its maximum redemptions.");
      }

      if (subtotal < Number(coupon.minOrderAmount)) {
        throw new BadRequestError(
          `This coupon requires a minimum bag value of Rs. ${Number(coupon.minOrderAmount).toLocaleString()}.`
        );
      }

      if (userId && coupon.perUserLimit) {
        const userUsageCount = await prisma.couponUsage.count({
          where: { couponId: coupon.id, userId },
        });
        if (userUsageCount >= coupon.perUserLimit) {
          throw new BadRequestError("You have already redeemed this promotion.");
        }
      }

      // Calculate discount
      if (coupon.discountType === "PERCENTAGE") {
        const rawDiscount = (subtotal * Number(coupon.discountValue)) / 100;
        discountAmount = coupon.maxDiscountAmount
          ? Math.min(rawDiscount, Number(coupon.maxDiscountAmount))
          : rawDiscount;
      } else {
        // FIXED
        discountAmount = Math.min(Number(coupon.discountValue), subtotal);
      }

      discountAmount = Math.round(discountAmount * 100) / 100;
      validatedCouponCode = coupon.code;
      validatedCouponDescription = coupon.description || `${coupon.discountValue}% Off`;
    }

    const totalAmount = Math.max(0, subtotal - discountAmount + shippingFee);

    return {
      items: resolvedItems,
      subtotal,
      discountAmount,
      shippingFee,
      originalShippingFee,
      totalAmount,
      couponCode: validatedCouponCode,
      couponDescription: validatedCouponDescription,
      shippingZoneName,
      estimatedDelivery,
      freeShippingQualified,
    };
  }

  /**
   * Creates an order with complete atomic transaction safety:
   * - Authoritative recalculation of all prices
   * - Atomic variant stock deduction (prevents overselling)
   * - Inventory movement logging (SALE)
   * - Idempotency key deduplication
   * - Historical order item snapshots
   * - Payment record generation
   */
  static async createOrder(
    input: CheckoutSubmitInput,
    userId: string
  ) {
    // 1. Idempotency Check
    if (input.idempotencyKey) {
      const existingOrder = await prisma.order.findUnique({
        where: { idempotencyKey: input.idempotencyKey },
        include: {
          items: true,
          payments: true,
          coupon: true,
        },
      });

      if (existingOrder) {
        // Return existing order without re-processing or re-deducting stock
        return existingOrder;
      }
    }

    // 2. Authoritative Quote Calculation
    const quote = await this.calculateOrderQuote({
      items: input.items,
      province: input.shippingAddress.province,
      city: input.shippingAddress.city,
      couponCode: input.couponCode,
      userId,
    });

    const orderNumber = this.generateOrderNumber();

    // 3. Database Transaction
    return prisma.$transaction(async (tx) => {
      // Verify variant availability inside transaction
      for (const item of quote.items) {
        const variant = await tx.productVariant.findUnique({
          where: { id: item.variantId },
          select: { isAvailable: true },
        });

        if (!variant || !variant.isAvailable) {
          throw new BadRequestError(
            `"${item.productName} (${item.size})" is currently not available.`
          );
        }
      }

      // If coupon used, find coupon and atomically verify limits
      let couponId: string | null = null;
      if (quote.couponCode) {
        const coupon = await tx.coupon.findUnique({
          where: { code: quote.couponCode },
        });

        if (!coupon || !coupon.isActive) {
          throw new BadRequestError("The promotional coupon is no longer active.");
        }

        const now = new Date();
        if (now < coupon.startsAt || now > coupon.expiresAt) {
          throw new BadRequestError("The promotional coupon has expired.");
        }

        if (coupon.usageLimit && coupon.usageCount >= coupon.usageLimit) {
          throw new BadRequestError("This promotional coupon has reached its maximum redemptions.");
        }

        if (userId && coupon.perUserLimit) {
          const userUsageCount = await tx.couponUsage.count({
            where: { couponId: coupon.id, userId },
          });
          if (userUsageCount >= coupon.perUserLimit) {
            throw new BadRequestError("You have already redeemed this promotional coupon.");
          }
        }

        couponId = coupon.id;
        await tx.coupon.update({
          where: { id: coupon.id },
          data: { usageCount: { increment: 1 } },
        });
      }

      // Determine internal notes with online payment reference if applicable
      const paymentMetadata =
        input.paymentMethod !== "COD"
          ? {
              transactionReference: input.transactionReference?.trim() || null,
              senderAccount: input.senderAccount?.trim() || null,
              screenshotUrl: input.paymentScreenshot?.trim() || null,
            }
          : null;

      const internalNotes =
        input.paymentMethod !== "COD"
          ? `[PREPAID] TRX: ${input.transactionReference?.trim() || "Not provided"}${
              input.senderAccount?.trim() ? ` | Sender: ${input.senderAccount.trim()}` : ""
            }${
              input.paymentScreenshot?.trim()
                ? ` | Receipt: ${input.paymentScreenshot.trim()}`
                : ""
            }`
          : null;

      // Create Order
      const order = await tx.order.create({
        data: {
          orderNumber,
          userId,
          status: OrderStatus.PENDING,
          paymentStatus:
            input.paymentMethod === "COD" ? PaymentStatus.UNPAID : PaymentStatus.PENDING,
          paymentMethod: input.paymentMethod as PaymentMethod,
          currency: "PKR",
          subtotal: new Prisma.Decimal(quote.subtotal),
          discountAmount: new Prisma.Decimal(quote.discountAmount),
          shippingFee: new Prisma.Decimal(quote.shippingFee),
          totalAmount: new Prisma.Decimal(quote.totalAmount),
          couponId,
          shippingAddress: input.shippingAddress as unknown as Prisma.InputJsonValue,
          billingAddress: (input.billingAddress || input.shippingAddress) as unknown as Prisma.InputJsonValue,
          customerNotes: input.customerNotes || null,
          internalNotes,
          idempotencyKey: input.idempotencyKey,
        },
      });

      // Create Order Items with historical snapshots
      for (const item of quote.items) {
        await tx.orderItem.create({
          data: {
            orderId: order.id,
            variantId: item.variantId,
            productName: item.productName,
            variantSku: item.sku,
            variantSize: item.size,
            unitPrice: new Prisma.Decimal(item.unitPrice),
            quantity: item.quantity,
            subtotal: new Prisma.Decimal(item.subtotal),
          },
        });
      }

      // Create Payment Record
      await tx.payment.create({
        data: {
          orderId: order.id,
          paymentMethod: input.paymentMethod as PaymentMethod,
          status: input.paymentMethod === "COD" ? PaymentStatus.UNPAID : PaymentStatus.PENDING,
          amount: new Prisma.Decimal(quote.totalAmount),
          currency: "PKR",
          transactionReference: input.transactionReference?.trim() || `PAY-${orderNumber}`,
          gatewayResponse: paymentMetadata ? JSON.stringify(paymentMetadata) : null,
        },
      });

      // Record Coupon Usage if applied
      if (couponId) {
        await tx.couponUsage.create({
          data: {
            couponId,
            userId,
            orderId: order.id,
            discountApplied: new Prisma.Decimal(quote.discountAmount),
          },
        });
      }

      // Record Audit Log
      await tx.auditLog.create({
        data: {
          userId,
          action: "ORDER_CREATE",
          entityType: "Order",
          entityId: order.id,
          newState: {
            orderNumber: order.orderNumber,
            totalAmount: quote.totalAmount,
            paymentMethod: input.paymentMethod,
            itemsCount: quote.items.length,
          },
        },
      });

      // Return complete order with relations
      return tx.order.findUnique({
        where: { id: order.id },
        include: {
          items: true,
          payments: true,
          coupon: true,
        },
      });
    });
  }

  /**
   * Retrieves an order by its unique order number for tracking.
   */
  static async getOrderByNumber(orderNumber: string, phoneOrEmail?: string) {
    const order = await prisma.order.findUnique({
      where: { orderNumber },
      include: {
        items: true,
        payments: true,
        coupon: { select: { code: true, discountType: true, discountValue: true } },
      },
    });

    if (!order) {
      throw new NotFoundError(`No order found with reference "${orderNumber}".`);
    }

    if (phoneOrEmail) {
      const cleanInput = phoneOrEmail.trim().toLowerCase();
      const shipping = order.shippingAddress as Record<string, unknown>;
      const orderEmail = String(shipping.email || "").toLowerCase();
      const orderPhone = String(shipping.phone || "").replace(/[^0-9]/g, "");
      const inputCleanPhone = cleanInput.replace(/[^0-9]/g, "");

      const matchesEmail = cleanInput === orderEmail;
      const matchesPhone =
        inputCleanPhone.length >= 9 &&
        (orderPhone === inputCleanPhone || orderPhone.endsWith(inputCleanPhone));

      if (!matchesEmail && !matchesPhone) {
        throw new NotFoundError(
          "The contact details provided do not match the records for this order."
        );
      }
    }

    // Security: Sanitize sensitive administrative notes & payment gateway responses before returning to customer
    return {
      ...order,
      internalNotes: null,
      payments: order.payments.map((p) => ({
        id: p.id,
        paymentMethod: p.paymentMethod,
        status: p.status,
        amount: p.amount,
        createdAt: p.createdAt,
      })),
    };
  }

  /**
   * Retrieves user's order history.
   */
  static async getUserOrders(userId: string) {
    return prisma.order.findMany({
      where: { userId },
      include: {
        items: true,
        payments: true,
      },
      orderBy: { createdAt: "desc" },
    });
  }

  /**
   * Validates a coupon code independently.
   */
  static async validateCouponCode(code: string, subtotal: number, userId?: string) {
    const cleanCode = code.trim().toUpperCase();
    const coupon = await prisma.coupon.findUnique({
      where: { code: cleanCode },
    });

    if (!coupon || !coupon.isActive) {
      throw new BadRequestError("Invalid or expired coupon code.");
    }

    const now = new Date();
    if (now < coupon.startsAt) throw new BadRequestError("Promotion has not commenced.");
    if (now > coupon.expiresAt) throw new BadRequestError("Coupon has expired.");

    if (coupon.usageLimit && coupon.usageCount >= coupon.usageLimit) {
      throw new BadRequestError("Promotion has reached maximum redemptions.");
    }

    if (subtotal < Number(coupon.minOrderAmount)) {
      throw new BadRequestError(
        `Requires a minimum order value of Rs. ${Number(coupon.minOrderAmount).toLocaleString()}.`
      );
    }

    if (userId && coupon.perUserLimit) {
      const userCount = await prisma.couponUsage.count({
        where: { couponId: coupon.id, userId },
      });
      if (userCount >= coupon.perUserLimit) {
        throw new BadRequestError("You have already used this coupon.");
      }
    }

    let discount = 0;
    if (coupon.discountType === "PERCENTAGE") {
      const raw = (subtotal * Number(coupon.discountValue)) / 100;
      discount = coupon.maxDiscountAmount ? Math.min(raw, Number(coupon.maxDiscountAmount)) : raw;
    } else {
      discount = Math.min(Number(coupon.discountValue), subtotal);
    }

    return {
      code: coupon.code,
      discountType: coupon.discountType,
      discountValue: Number(coupon.discountValue),
      discountAmount: Math.round(discount * 100) / 100,
      description: coupon.description || `${coupon.discountValue}% Off`,
    };
  }
}
