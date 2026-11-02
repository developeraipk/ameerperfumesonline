import { prisma } from "@/lib/prisma";
import {
  OrderStatus,
  PaymentStatus,
  PaymentMethod,
  CouponType,
  Prisma,
} from "@prisma/client";
import { NotFoundError, BadRequestError, ConflictError } from "@/lib/exceptions";

export class AdminService {
  /**
   * Calculates comprehensive real-time business and financial metrics
   * directly from MariaDB.
   */
  static async getDashboardMetrics() {
    const [
      totalOrders,
      pendingOrders,
      confirmedOrders,
      processingOrders,
      shippedOrders,
      deliveredOrders,
      cancelledOrders,
      totalCustomers,
      totalProducts,
      lowStockVariants,
      recentOrders,
    ] = await Promise.all([
      prisma.order.count(),
      prisma.order.count({ where: { status: OrderStatus.PENDING } }),
      prisma.order.count({ where: { status: OrderStatus.CONFIRMED } }),
      prisma.order.count({ where: { status: OrderStatus.PROCESSING } }),
      prisma.order.count({ where: { status: OrderStatus.SHIPPED } }),
      prisma.order.count({ where: { status: OrderStatus.DELIVERED } }),
      prisma.order.count({ where: { status: OrderStatus.CANCELLED } }),
      prisma.user.count({ where: { role: "CUSTOMER" } }),
      prisma.product.count({ where: { status: "ACTIVE" } }),
      prisma.productVariant.findMany({
        where: {
          stockQuantity: { lte: 5 },
          isAvailable: true,
          product: { status: "ACTIVE" },
        },
        include: { product: { select: { name: true, slug: true } } },
        take: 5,
      }),
      prisma.order.findMany({
        take: 8,
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { name: true, email: true } },
          items: { select: { productName: true, variantSize: true, quantity: true } },
        },
      }),
    ]);

    // Financial aggregates (Gross Sales vs Paid Revenue vs Unpaid COD)
    const validOrders = await prisma.order.findMany({
      where: {
        status: { notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED] },
      },
      select: {
        totalAmount: true,
        paymentStatus: true,
        paymentMethod: true,
      },
    });

    let grossSales = 0;
    let paidRevenue = 0;
    let unpaidCodAmount = 0;
    let pendingIbftAmount = 0;

    for (const ord of validOrders) {
      const amt = Number(ord.totalAmount);
      grossSales += amt;

      if (ord.paymentStatus === PaymentStatus.PAID) {
        paidRevenue += amt;
      } else if (ord.paymentMethod === PaymentMethod.COD) {
        unpaidCodAmount += amt;
      } else if (
        ord.paymentMethod === PaymentMethod.BANK_TRANSFER ||
        ord.paymentMethod === PaymentMethod.JAZZCASH ||
        ord.paymentMethod === PaymentMethod.EASYPAISA
      ) {
        pendingIbftAmount += amt;
      }
    }

    return {
      financials: {
        grossSales,
        paidRevenue,
        unpaidCodAmount,
        pendingIbftAmount,
      },
      counts: {
        totalOrders,
        pendingOrders,
        confirmedOrders,
        processingOrders,
        shippedOrders,
        deliveredOrders,
        cancelledOrders,
        totalCustomers,
        totalProducts,
        lowStockCount: lowStockVariants.length,
      },
      lowStockVariants,
      recentOrders,
    };
  }

  // ---------------------------------------------------------------------------
  // ORDER OPERATIONS
  // ---------------------------------------------------------------------------

  /**
   * Fetches paginated, filtered, and searchable orders for administration.
   */
  static async getAdminOrders(params: {
    status?: OrderStatus;
    paymentStatus?: PaymentStatus;
    paymentMethod?: PaymentMethod;
    search?: string;
    page?: number;
    limit?: number;
  } = {}) {
    const {
      status,
      paymentStatus,
      paymentMethod,
      search,
      page = 1,
      limit = 20,
    } = params;

    const skip = (page - 1) * limit;
    const where: Prisma.OrderWhereInput = {};

    if (status) where.status = status;
    if (paymentStatus) where.paymentStatus = paymentStatus;
    if (paymentMethod) where.paymentMethod = paymentMethod;

    if (search) {
      where.OR = [
        { orderNumber: { contains: search } },
        { trackingNumber: { contains: search } },
        { user: { name: { contains: search } } },
        { user: { email: { contains: search } } },
        { user: { phone: { contains: search } } },
      ];
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          user: { select: { id: true, name: true, email: true, phone: true } },
          items: true,
          payments: true,
          coupon: { select: { code: true } },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.order.count({ where }),
    ]);

    return {
      orders,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Fetches single complete order by ID for operational review.
   */
  static async getAdminOrderById(orderId: string) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        user: true,
        items: {
          include: {
            variant: {
              select: {
                id: true,
                stockQuantity: true,
                product: { select: { id: true, name: true, slug: true } },
              },
            },
          },
        },
        payments: true,
        coupon: true,
        usages: true,
      },
    });

    if (!order) {
      throw new NotFoundError("Order not found.");
    }

    return order;
  }

  /**
   * Updates order fulfillment status and optional tracking number.
   */
  static async updateOrderStatus(params: {
    orderId: string;
    status: OrderStatus;
    trackingNumber?: string | null;
    internalNotes?: string | null;
    adminId?: string;
  }) {
    const { orderId, status, trackingNumber, internalNotes, adminId } = params;

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundError("Order not found.");

    if (order.status === OrderStatus.CANCELLED) {
      throw new BadRequestError("Cannot transition a cancelled order.");
    }

    const updated = await prisma.order.update({
      where: { id: orderId },
      data: {
        status,
        ...(trackingNumber !== undefined ? { trackingNumber } : {}),
        ...(internalNotes !== undefined ? { internalNotes } : {}),
      },
    });

    // Record audit log
    await prisma.auditLog.create({
      data: {
        userId: adminId || null,
        action: "ORDER_STATUS_UPDATE",
        entityType: "Order",
        entityId: orderId,
        previousState: { status: order.status, trackingNumber: order.trackingNumber },
        newState: { status: updated.status, trackingNumber: updated.trackingNumber },
      },
    });

    return updated;
  }

  /**
   * Updates payment status on an order (e.g. marking COD as PAID upon collection).
   */
  static async updatePaymentStatus(params: {
    orderId: string;
    paymentStatus: PaymentStatus;
    adminId?: string;
  }) {
    const { orderId, paymentStatus, adminId } = params;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { payments: true },
    });
    if (!order) throw new NotFoundError("Order not found.");

    return prisma.$transaction(async (tx) => {
      const updatedOrder = await tx.order.update({
        where: { id: orderId },
        data: { paymentStatus },
      });

      // Update payment record
      if (order.payments.length > 0) {
        await tx.payment.updateMany({
          where: { orderId },
          data: {
            status: paymentStatus,
            ...(paymentStatus === PaymentStatus.PAID ? { paidAt: new Date() } : {}),
          },
        });
      }

      await tx.auditLog.create({
        data: {
          userId: adminId || null,
          action: "ORDER_PAYMENT_UPDATE",
          entityType: "Order",
          entityId: orderId,
          previousState: { paymentStatus: order.paymentStatus },
          newState: { paymentStatus },
        },
      });

      return updatedOrder;
    });
  }

  /**
   * Cancels an order and automatically restores variant stock levels in MariaDB.
   */
  static async cancelOrder(params: {
    orderId: string;
    reason: string;
    adminId?: string;
  }) {
    const { orderId, reason, adminId } = params;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { items: true },
    });
    if (!order) throw new NotFoundError("Order not found.");

    if (order.status === OrderStatus.CANCELLED) {
      throw new BadRequestError("This order is already cancelled.");
    }
    if (order.status === OrderStatus.DELIVERED) {
      throw new BadRequestError("Delivered orders must be processed via Returns.");
    }

    return prisma.$transaction(async (tx) => {
      // 1. Restore stock for each item
      for (const item of order.items) {
        if (item.variantId) {
          const variant = await tx.productVariant.findUnique({
            where: { id: item.variantId },
          });

          if (variant) {
            const newStock = variant.stockQuantity + item.quantity;

            await tx.productVariant.update({
              where: { id: item.variantId },
              data: { stockQuantity: newStock },
            });

            await tx.inventoryMovement.create({
              data: {
                variantId: item.variantId,
                type: "CANCELLATION",
                quantityChange: item.quantity,
                quantityAfter: newStock,
                referenceId: order.orderNumber,
                reason: `Order cancelled: ${reason}`,
                performedById: adminId || null,
              },
            });
          }
        }
      }

      // 2. Decrement coupon usage if applied
      if (order.couponId) {
        await tx.coupon.update({
          where: { id: order.couponId },
          data: { usageCount: { decrement: 1 } },
        });
        await tx.couponUsage.deleteMany({
          where: { orderId: order.id },
        });
      }

      // 3. Mark order as CANCELLED
      const updatedOrder = await tx.order.update({
        where: { id: orderId },
        data: {
          status: OrderStatus.CANCELLED,
          cancellationReason: reason,
        },
      });

      // 4. Record audit log
      await tx.auditLog.create({
        data: {
          userId: adminId || null,
          action: "ORDER_CANCEL",
          entityType: "Order",
          entityId: orderId,
          previousState: { status: order.status },
          newState: { status: OrderStatus.CANCELLED, cancellationReason: reason },
        },
      });

      return updatedOrder;
    });
  }

  // ---------------------------------------------------------------------------
  // INVENTORY OPERATIONS
  // ---------------------------------------------------------------------------

  /**
   * Fetches all product variants with stock levels, product details, and low-stock indicators.
   */
  static async getInventoryVariants() {
    return prisma.productVariant.findMany({
      include: {
        product: {
          select: { id: true, name: true, slug: true, status: true, brand: true },
        },
      },
      orderBy: [{ stockQuantity: "asc" }, { product: { name: "asc" } }],
    });
  }

  /**
   * Fetches inventory movement history ledger.
   */
  static async getInventoryMovements(limit = 50, variantId?: string) {
    return prisma.inventoryMovement.findMany({
      where: variantId ? { variantId } : {},
      include: {
        variant: {
          include: {
            product: { select: { name: true, slug: true } },
          },
        },
        performedBy: { select: { name: true, email: true } },
      },
      orderBy: { createdAt: "desc" },
      take: limit,
    });
  }

  /**
   * Performs a manual stock adjustment with mandatory reason and ledger entry.
   */
  static async adjustStock(params: {
    variantId: string;
    quantityChange: number;
    reason: string;
    adminId?: string;
  }) {
    const { variantId, quantityChange, reason, adminId } = params;

    const variant = await prisma.productVariant.findUnique({
      where: { id: variantId },
      include: { product: { select: { name: true } } },
    });
    if (!variant) throw new NotFoundError("Product variant not found.");

    const newStock = variant.stockQuantity + quantityChange;
    if (newStock < 0) {
      throw new BadRequestError(
        `Adjustment would result in negative stock (${newStock}). Current stock is ${variant.stockQuantity}.`
      );
    }

    return prisma.$transaction(async (tx) => {
      const updatedVariant = await tx.productVariant.update({
        where: { id: variantId },
        data: { stockQuantity: newStock },
      });

      const movement = await tx.inventoryMovement.create({
        data: {
          variantId,
          type: "ADJUSTMENT_MANUAL",
          quantityChange,
          quantityAfter: newStock,
          reason,
          performedById: adminId || null,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: adminId || null,
          action: "INVENTORY_ADJUST",
          entityType: "ProductVariant",
          entityId: variantId,
          previousState: { stockQuantity: variant.stockQuantity },
          newState: { stockQuantity: newStock, reason },
        },
      });

      return { variant: updatedVariant, movement };
    });
  }

  // ---------------------------------------------------------------------------
  // CUSTOMER DIRECTORY OPERATIONS
  // ---------------------------------------------------------------------------

  /**
   * Fetches customer list with lifetime metrics (total orders, total spend).
   */
  static async getAdminCustomers(params: {
    search?: string;
    page?: number;
    limit?: number;
  } = {}) {
    const { search, page = 1, limit = 20 } = params;
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = {
      role: "CUSTOMER",
    };

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
        { phone: { contains: search } },
      ];
    }

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          isActive: true,
          createdAt: true,
          orders: {
            where: {
              status: { notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED] },
            },
            select: { totalAmount: true },
          },
          addresses: {
            where: { isDefaultShipping: true },
            take: 1,
            select: { city: true, province: true },
          },
          _count: { select: { orders: true } },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.user.count({ where }),
    ]);

    const formatted = users.map((u) => {
      const totalSpend = u.orders.reduce((acc, o) => acc + Number(o.totalAmount), 0);
      const defaultAddress = u.addresses[0];
      return {
        id: u.id,
        name: u.name || "Anonymous Patron",
        email: u.email,
        phone: u.phone,
        isActive: u.isActive,
        createdAt: u.createdAt,
        totalOrders: u._count.orders,
        totalSpend,
        location: defaultAddress ? `${defaultAddress.city}, ${defaultAddress.province}` : "Pakistan",
      };
    });

    return {
      customers: formatted,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Fetches single customer profile with all orders and saved addresses.
   */
  static async getAdminCustomerById(userId: string) {
    const customer = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        isActive: true,
        createdAt: true,
        addresses: true,
        orders: {
          include: { items: true, payments: true },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!customer) throw new NotFoundError("Customer not found.");

    const totalSpend = customer.orders
      .filter((o) => o.status !== OrderStatus.CANCELLED && o.status !== OrderStatus.REFUNDED)
      .reduce((acc, o) => acc + Number(o.totalAmount), 0);

    return {
      ...customer,
      totalSpend,
    };
  }

  // ---------------------------------------------------------------------------
  // COUPON OPERATIONS
  // ---------------------------------------------------------------------------

  /**
   * Fetches all promotional coupons.
   */
  static async getAdminCoupons() {
    return prisma.coupon.findMany({
      include: {
        _count: { select: { usages: true, orders: true } },
      },
      orderBy: { createdAt: "desc" },
    });
  }

  /**
   * Creates a new coupon code.
   */
  static async createCoupon(
    input: {
      code: string;
      description?: string | null;
      discountType: CouponType;
      discountValue: number;
      minOrderAmount?: number;
      maxDiscountAmount?: number | null;
      usageLimit?: number | null;
      perUserLimit?: number;
      startsAt: Date;
      expiresAt: Date;
      isActive?: boolean;
    },
    adminId?: string
  ) {
    const code = input.code.trim().toUpperCase();
    const existing = await prisma.coupon.findUnique({ where: { code } });
    if (existing) {
      throw new ConflictError(`Coupon with code "${code}" already exists.`);
    }

    const coupon = await prisma.coupon.create({
      data: {
        code,
        description: input.description || null,
        discountType: input.discountType,
        discountValue: new Prisma.Decimal(input.discountValue),
        minOrderAmount: new Prisma.Decimal(input.minOrderAmount || 0),
        maxDiscountAmount: input.maxDiscountAmount
          ? new Prisma.Decimal(input.maxDiscountAmount)
          : null,
        usageLimit: input.usageLimit || null,
        perUserLimit: input.perUserLimit || 1,
        startsAt: input.startsAt,
        expiresAt: input.expiresAt,
        isActive: input.isActive ?? true,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: adminId || null,
        action: "COUPON_CREATE",
        entityType: "Coupon",
        entityId: coupon.id,
        newState: { code, discountType: input.discountType, discountValue: input.discountValue },
      },
    });

    return coupon;
  }

  /**
   * Toggles coupon active status.
   */
  static async toggleCouponStatus(couponId: string, isActive: boolean, adminId?: string) {
    const coupon = await prisma.coupon.findUnique({ where: { id: couponId } });
    if (!coupon) throw new NotFoundError("Coupon not found.");

    const updated = await prisma.coupon.update({
      where: { id: couponId },
      data: { isActive },
    });

    await prisma.auditLog.create({
      data: {
        userId: adminId || null,
        action: "COUPON_STATUS_TOGGLE",
        entityType: "Coupon",
        entityId: couponId,
        previousState: { isActive: coupon.isActive },
        newState: { isActive },
      },
    });

    return updated;
  }

  // ---------------------------------------------------------------------------
  // STORE SETTINGS & SHIPPING ZONES
  // ---------------------------------------------------------------------------

  /**
   * Fetches all store settings and shipping zones.
   */
  static async getStoreSettings() {
    const [settings, shippingZones] = await Promise.all([
      prisma.storeSetting.findMany({ orderBy: { key: "asc" } }),
      prisma.shippingZone.findMany({ orderBy: { rate: "asc" } }),
    ]);

    return { settings, shippingZones };
  }

  /**
   * Updates or upserts a store setting key.
   */
  static async updateStoreSetting(key: string, value: string, adminId?: string) {
    const existing = await prisma.storeSetting.findUnique({ where: { key } });

    const updated = await prisma.storeSetting.upsert({
      where: { key },
      create: { key, value, isPublic: true },
      update: { value },
    });

    await prisma.auditLog.create({
      data: {
        userId: adminId || null,
        action: "SETTING_UPDATE",
        entityType: "StoreSetting",
        entityId: updated.id,
        previousState: { key, value: existing?.value },
        newState: { key, value },
      },
    });

    return updated;
  }

  /**
   * Updates shipping zone rates.
   */
  static async updateShippingZone(params: {
    zoneId: string;
    rate: number;
    freeShippingThreshold?: number | null;
    estimatedDays?: string;
    isActive?: boolean;
    adminId?: string;
  }) {
    const { zoneId, rate, freeShippingThreshold, estimatedDays, isActive, adminId } = params;

    const zone = await prisma.shippingZone.findUnique({ where: { id: zoneId } });
    if (!zone) throw new NotFoundError("Shipping zone not found.");

    const updated = await prisma.shippingZone.update({
      where: { id: zoneId },
      data: {
        rate: new Prisma.Decimal(rate),
        freeShippingThreshold:
          freeShippingThreshold !== undefined
            ? freeShippingThreshold
              ? new Prisma.Decimal(freeShippingThreshold)
              : null
            : zone.freeShippingThreshold,
        ...(estimatedDays !== undefined ? { estimatedDays } : {}),
        ...(isActive !== undefined ? { isActive } : {}),
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: adminId || null,
        action: "SHIPPING_ZONE_UPDATE",
        entityType: "ShippingZone",
        entityId: zoneId,
        previousState: { rate: zone.rate, name: zone.name },
        newState: { rate: updated.rate, name: updated.name },
      },
    });

    return updated;
  }
}
