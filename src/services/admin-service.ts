import { prisma } from "@/lib/prisma";
import {
  OrderStatus,
  PaymentStatus,
  PaymentMethod,
  CouponType,
  Prisma,
} from "@prisma/client";
import { NotFoundError, BadRequestError, ConflictError, ForbiddenError } from "@/lib/exceptions";
import { isProtectedSettingKey } from "@/lib/super-admin-security";

export class AdminService {
  /**
   * Calculates comprehensive real-time business and financial metrics
   * directly from MariaDB.
   */
  static async getDashboardMetrics() {
    const [
      orderStatusGroups,
      totalOrders,
      totalCustomers,
      totalProducts,
      recentOrders,
      grossAggregate,
      paidAggregate,
      unpaidCodAggregate,
      pendingIbftAggregate,
    ] = await Promise.all([
      prisma.order.groupBy({
        by: ["status"],
        _count: { _all: true },
      }),
      prisma.order.count(),
      prisma.user.count({ where: { role: "CUSTOMER" } }),
      prisma.product.count({ where: { status: "ACTIVE" } }),
      prisma.order.findMany({
        take: 8,
        orderBy: { createdAt: "desc" },
        include: {
          user: { select: { name: true, email: true, phone: true } },
          items: { select: { productName: true, variantSize: true, quantity: true } },
        },
      }),
      // Authoritative database-engine aggregates (avoids pulling all rows into Node.js memory)
      prisma.order.aggregate({
        where: { status: { notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED] } },
        _sum: { totalAmount: true },
      }),
      prisma.order.aggregate({
        where: {
          status: { notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED] },
          paymentStatus: PaymentStatus.PAID,
        },
        _sum: { totalAmount: true },
      }),
      prisma.order.aggregate({
        where: {
          status: { notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED] },
          paymentStatus: { not: PaymentStatus.PAID },
          paymentMethod: PaymentMethod.COD,
        },
        _sum: { totalAmount: true },
      }),
      prisma.order.aggregate({
        where: {
          status: { notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED] },
          paymentStatus: { not: PaymentStatus.PAID },
          paymentMethod: { in: [PaymentMethod.BANK_TRANSFER, PaymentMethod.JAZZCASH, PaymentMethod.EASYPAISA] },
        },
        _sum: { totalAmount: true },
      }),
    ]);

    const statusCountMap: Record<string, number> = {};
    for (const group of orderStatusGroups) {
      statusCountMap[group.status] = group._count._all;
    }

    const pendingOrders = statusCountMap[OrderStatus.PENDING] || 0;
    const confirmedOrders = statusCountMap[OrderStatus.CONFIRMED] || 0;
    const processingOrders = statusCountMap[OrderStatus.PROCESSING] || 0;
    const shippedOrders = statusCountMap[OrderStatus.SHIPPED] || 0;
    const deliveredOrders = statusCountMap[OrderStatus.DELIVERED] || 0;
    const cancelledOrders = statusCountMap[OrderStatus.CANCELLED] || 0;

    const grossSales = Number(grossAggregate._sum.totalAmount || 0);
    const paidRevenue = Number(paidAggregate._sum.totalAmount || 0);
    const unpaidCodAmount = Number(unpaidCodAggregate._sum.totalAmount || 0);
    const pendingIbftAmount = Number(pendingIbftAggregate._sum.totalAmount || 0);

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
        lowStockCount: 0,
      },
      lowStockVariants: [],
      recentOrders,
    };
  }

  // ---------------------------------------------------------------------------
  // ORDER OPERATIONS
  // ---------------------------------------------------------------------------

  /**
   * Fetches daily orders breakdown and performance analytics for a single date or date range.
   * Timezone: Uses Pakistan Standard Time (UTC+5) boundary matching the local store operations.
   */
  static async getDailyOrdersReport(params: {
    date?: string;
    startDate?: string;
    endDate?: string;
    mode?: "single" | "range" | "all";
  } = {}) {
    const todayStr = new Date().toISOString().slice(0, 10);

    // 1. Fetch available active dates with orders from DB
    const recentOrdersDates = await prisma.order.findMany({
      select: { createdAt: true },
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    const dateCountsMap = new Map<string, number>();
    for (const ro of recentOrdersDates) {
      const dStr = ro.createdAt.toISOString().slice(0, 10);
      dateCountsMap.set(dStr, (dateCountsMap.get(dStr) || 0) + 1);
    }

    const availableActiveDates = Array.from(dateCountsMap.entries()).map(
      ([dateStr, count]) => ({
        date: dateStr,
        orderCount: count,
      })
    );

    const latestActiveDate = availableActiveDates[0]?.date || todayStr;
    const hasTodayOrders = (dateCountsMap.get(todayStr) || 0) > 0;

    const isAllMode = params.date === "all" || params.mode === "all";
    const isRangeMode = !isAllMode && (Boolean(params.startDate) && Boolean(params.endDate));

    let start: Date | null = null;
    let end: Date | null = null;
    let targetDateStr = params.date;
    let isAutoSelectedLatest = false;

    if (isAllMode) {
      // No date filter
      targetDateStr = "all";
    } else if (isRangeMode) {
      start = new Date(`${params.startDate}T00:00:00.000+05:00`);
      end = new Date(`${params.endDate}T23:59:59.999+05:00`);
      targetDateStr = `${params.startDate} to ${params.endDate}`;
    } else {
      // Single date
      if (!targetDateStr) {
        // If today has 0 orders but we have active dates in DB, default to latest active date so user sees data immediately
        if (!hasTodayOrders && availableActiveDates.length > 0) {
          targetDateStr = latestActiveDate;
          isAutoSelectedLatest = true;
        } else {
          targetDateStr = todayStr;
        }
      }

      start = new Date(`${targetDateStr}T00:00:00.000+05:00`);
      end = new Date(`${targetDateStr}T23:59:59.999+05:00`);
    }

    const whereClause: Prisma.OrderWhereInput = {};
    if (start && end) {
      whereClause.createdAt = {
        gte: start,
        lte: end,
      };
    }

    const orders = await prisma.order.findMany({
      where: whereClause,
      include: {
        user: {
          select: { id: true, name: true, email: true, phone: true },
        },
        items: {
          select: {
            id: true,
            productName: true,
            variantSize: true,
            variantSku: true,
            unitPrice: true,
            quantity: true,
            subtotal: true,
          },
        },
        payments: {
          select: {
            id: true,
            paymentMethod: true,
            status: true,
            amount: true,
            transactionReference: true,
          },
          take: 1,
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const totalOrders = orders.length;
    const cancelledOrders = orders.filter((o) => o.status === OrderStatus.CANCELLED);
    const activeOrders = orders.filter((o) => o.status !== OrderStatus.CANCELLED);

    const totalRevenue = activeOrders.reduce(
      (sum, o) => sum + Number(o.totalAmount),
      0
    );

    const totalPerfumesSold = activeOrders.reduce((sum, o) => {
      return sum + o.items.reduce((itemSum, item) => itemSum + item.quantity, 0);
    }, 0);

    // Call Verification Statuses
    const pendingCalls = orders.filter(
      (o) => o.status === OrderStatus.PENDING && !o.internalNotes?.includes("CALL_UNANSWERED")
    ).length;

    const unansweredCalls = orders.filter(
      (o) => o.status === OrderStatus.PENDING && o.internalNotes?.includes("CALL_UNANSWERED")
    ).length;

    const confirmedOrders = orders.filter((o) => o.status === OrderStatus.CONFIRMED).length;

    // Dispatch & Fulfillment Statuses
    const processingOrders = orders.filter((o) => o.status === OrderStatus.PROCESSING).length;
    const shippedOrders = orders.filter((o) => o.status === OrderStatus.SHIPPED).length;
    const deliveredOrders = orders.filter((o) => o.status === OrderStatus.DELIVERED).length;
    const cancelledCount = cancelledOrders.length;

    // Payment methods
    const codOrders = activeOrders.filter((o) => o.paymentMethod === PaymentMethod.COD);
    const prepaidOrders = activeOrders.filter((o) => o.paymentMethod !== PaymentMethod.COD);

    const codRevenue = codOrders.reduce((sum, o) => sum + Number(o.totalAmount), 0);
    const prepaidRevenue = prepaidOrders.reduce((sum, o) => sum + Number(o.totalAmount), 0);

    // Calculate top perfumes sold on that date
    const perfumeSalesMap = new Map<
      string,
      {
        productName: string;
        variantSize: string;
        quantitySold: number;
        revenue: number;
      }
    >();

    for (const o of activeOrders) {
      for (const item of o.items) {
        const key = `${item.productName}__${item.variantSize}`;
        const existing = perfumeSalesMap.get(key);
        if (existing) {
          existing.quantitySold += item.quantity;
          existing.revenue += Number(item.subtotal);
        } else {
          perfumeSalesMap.set(key, {
            productName: item.productName,
            variantSize: item.variantSize,
            quantitySold: item.quantity,
            revenue: Number(item.subtotal),
          });
        }
      }
    }

    const topPerfumesSold = Array.from(perfumeSalesMap.values()).sort(
      (a, b) => b.quantitySold - a.quantitySold
    );

    // Formatted orders for UI
    const formattedOrders = orders.map((o) => ({
      id: o.id,
      orderNumber: o.orderNumber,
      createdAt: o.createdAt.toISOString(),
      status: o.status,
      paymentStatus: o.paymentStatus,
      paymentMethod: o.paymentMethod,
      totalAmount: Number(o.totalAmount),
      subtotal: Number(o.subtotal),
      shippingFee: Number(o.shippingFee),
      discountAmount: Number(o.discountAmount),
      trackingNumber: o.trackingNumber,
      internalNotes: o.internalNotes,
      customerNotes: o.customerNotes,
      shippingAddress: (o.shippingAddress as Record<string, string>) || null,
      user: {
        id: o.user.id,
        name: o.user.name,
        email: o.user.email,
        phone: o.user.phone,
      },
      items: o.items.map((i) => ({
        id: i.id,
        productName: i.productName,
        variantSize: i.variantSize,
        unitPrice: Number(i.unitPrice),
        quantity: i.quantity,
        subtotal: Number(i.subtotal),
      })),
      transactionReference: o.payments[0]?.transactionReference || null,
    }));

    return {
      dateRange: {
        mode: isAllMode ? ("all" as const) : isRangeMode ? ("range" as const) : ("single" as const),
        selectedDate: targetDateStr,
        startDate: start ? start.toISOString() : null,
        endDate: end ? end.toISOString() : null,
        todayDate: todayStr,
        latestActiveDate,
        isAutoSelectedLatest,
        availableActiveDates,
      },
      summary: {
        totalOrders,
        activeOrdersCount: activeOrders.length,
        totalRevenue,
        totalPerfumesSold,
        averageOrderValue: activeOrders.length > 0 ? Math.round(totalRevenue / activeOrders.length) : 0,
        pendingCalls,
        unansweredCalls,
        confirmedOrders,
        processingOrders,
        shippedOrders,
        deliveredOrders,
        cancelledCount,
        codOrdersCount: codOrders.length,
        codRevenue,
        prepaidOrdersCount: prepaidOrders.length,
        prepaidRevenue,
      },
      topPerfumesSold,
      orders: formattedOrders,
    };
  }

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
    userRole?: string;
  } = {}) {
    const {
      status,
      paymentStatus,
      paymentMethod,
      search,
      page = 1,
      limit = 20,
      userRole,
    } = params;

    const skip = (page - 1) * limit;
    const where: Prisma.OrderWhereInput = {};

    if (userRole && userRole !== "SUPER_ADMIN") {
      if (status && status !== OrderStatus.PENDING) {
        where.status = status;
      } else {
        where.status = {
          in: [
            OrderStatus.CONFIRMED,
            OrderStatus.PROCESSING,
            OrderStatus.SHIPPED,
            OrderStatus.DELIVERED,
          ],
        };
      }
    } else if (status) {
      where.status = status;
    }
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
   * Updates order fulfillment status, optional tracking number, and optional atomic payment confirmation.
   */
  static async updateOrderStatus(params: {
    orderId: string;
    status?: OrderStatus;
    trackingNumber?: string | null;
    internalNotes?: string | null;
    shippingAddress?: Record<string, unknown>;
    markAsPaid?: boolean;
    adminId?: string;
  }) {
    const {
      orderId,
      status,
      trackingNumber,
      internalNotes,
      shippingAddress,
      markAsPaid,
      adminId,
    } = params;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { payments: true },
    });
    if (!order) throw new NotFoundError("Order not found.");

    if (order.status === OrderStatus.CANCELLED && status && status !== OrderStatus.CANCELLED) {
      throw new BadRequestError("Cannot transition a cancelled order.");
    }

    const shouldMarkPaid =
      markAsPaid === true && order.paymentStatus !== PaymentStatus.PAID;

    const dataToUpdate: Prisma.OrderUpdateInput = {};
    if (status !== undefined) dataToUpdate.status = status;
    if (trackingNumber !== undefined) dataToUpdate.trackingNumber = trackingNumber;
    if (internalNotes !== undefined) dataToUpdate.internalNotes = internalNotes;
    if (shippingAddress !== undefined) {
      dataToUpdate.shippingAddress = shippingAddress as Prisma.InputJsonValue;
    }
    if (shouldMarkPaid) {
      dataToUpdate.paymentStatus = PaymentStatus.PAID;
    }

    return prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id: orderId },
        data: dataToUpdate,
      });

      if (shouldMarkPaid && order.payments.length > 0) {
        await tx.payment.updateMany({
          where: { orderId },
          data: {
            status: PaymentStatus.PAID,
            paidAt: new Date(),
          },
        });
      }

      // Record audit log
      await tx.auditLog.create({
        data: {
          userId: adminId || null,
          action: shippingAddress ? "ORDER_ADDRESS_UPDATE" : "ORDER_STATUS_UPDATE",
          entityType: "Order",
          entityId: orderId,
          previousState: {
            status: order.status,
            paymentStatus: order.paymentStatus,
            trackingNumber: order.trackingNumber,
            ...(shippingAddress ? { shippingAddress: order.shippingAddress } : {}),
          },
          newState: {
            status: updated.status,
            paymentStatus: updated.paymentStatus,
            trackingNumber: updated.trackingNumber,
            ...(shippingAddress ? { shippingAddress: updated.shippingAddress } : {}),
          },
        },
      });

      return updated;
    });
  }

  /**
   * Updates payment status on an order (e.g. marking COD as PAID, or rejecting invalid proof).
   */
  static async updatePaymentStatus(params: {
    orderId: string;
    paymentStatus: PaymentStatus;
    reason?: string;
    adminId?: string;
  }) {
    const { orderId, paymentStatus, reason, adminId } = params;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { payments: true },
    });
    if (!order) throw new NotFoundError("Order not found.");

    return prisma.$transaction(async (tx) => {
      let updatedInternalNotes = order.internalNotes;
      if (reason && reason.trim()) {
        const cleanReason = reason.trim();
        const prefix = paymentStatus === PaymentStatus.FAILED ? "PAYMENT_REJECTED" : "PAYMENT_NOTE";
        updatedInternalNotes = order.internalNotes
          ? `${order.internalNotes} | [${prefix}]: ${cleanReason}`
          : `[${prefix}]: ${cleanReason}`;
      }

      const updatedOrder = await tx.order.update({
        where: { id: orderId },
        data: {
          paymentStatus,
          ...(updatedInternalNotes !== order.internalNotes ? { internalNotes: updatedInternalNotes } : {}),
        },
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
          newState: { paymentStatus, reason: reason || null },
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
      // 1. Decrement coupon usage if applied
      if (order.couponId) {
        await tx.coupon.update({
          where: { id: order.couponId },
          data: { usageCount: { decrement: 1 } },
        });
        await tx.couponUsage.deleteMany({
          where: { orderId: order.id },
        });
      }

      // 2. Mark order as CANCELLED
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
   * Fetches all non-protected store settings and shipping zones.
   */
  static async getStoreSettings() {
    const [settings, shippingZones] = await Promise.all([
      prisma.storeSetting.findMany({
        where: {
          NOT: {
            key: { startsWith: "super_admin_" },
          },
        },
        orderBy: { key: "asc" },
      }),
      prisma.shippingZone.findMany({ orderBy: { rate: "asc" } }),
    ]);

    return { settings, shippingZones };
  }

  /**
   * Updates or upserts a store setting key.
   */
  static async updateStoreSetting(key: string, value: string, adminId?: string) {
    if (isProtectedSettingKey(key)) {
      throw new ForbiddenError("This security setting cannot be modified here.");
    }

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
   * Updates shipping zone rates and details.
   */
  static async updateShippingZone(params: {
    zoneId: string;
    name?: string;
    regions?: string;
    rate?: number;
    freeShippingThreshold?: number | null;
    estimatedDays?: string;
    isActive?: boolean;
    adminId?: string;
  }) {
    const { zoneId, name, regions, rate, freeShippingThreshold, estimatedDays, isActive, adminId } = params;

    const zone = await prisma.shippingZone.findUnique({ where: { id: zoneId } });
    if (!zone) throw new NotFoundError("Shipping zone not found.");

    const updated = await prisma.shippingZone.update({
      where: { id: zoneId },
      data: {
        ...(name !== undefined ? { name: name.trim() } : {}),
        ...(regions !== undefined ? { regions: regions.trim() } : {}),
        ...(rate !== undefined ? { rate: new Prisma.Decimal(rate) } : {}),
        freeShippingThreshold:
          freeShippingThreshold !== undefined
            ? freeShippingThreshold
              ? new Prisma.Decimal(freeShippingThreshold)
              : null
            : zone.freeShippingThreshold,
        ...(estimatedDays !== undefined ? { estimatedDays: estimatedDays.trim() } : {}),
        ...(isActive !== undefined ? { isActive } : {}),
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: adminId || null,
        action: "SHIPPING_ZONE_UPDATE",
        entityType: "ShippingZone",
        entityId: zoneId,
        previousState: { rate: zone.rate, name: zone.name, regions: zone.regions, isActive: zone.isActive },
        newState: { rate: updated.rate, name: updated.name, regions: updated.regions, isActive: updated.isActive },
      },
    });

    return updated;
  }

  /**
   * Creates a new shipping zone or city delivery rate.
   */
  static async createShippingZone(params: {
    name: string;
    regions: string;
    rate: number;
    freeShippingThreshold?: number | null;
    estimatedDays?: string;
    isActive?: boolean;
    adminId?: string;
  }) {
    const { name, regions, rate, freeShippingThreshold, estimatedDays = "2-4 Business Days", isActive = true, adminId } = params;

    const created = await prisma.shippingZone.create({
      data: {
        name: name.trim(),
        regions: regions.trim(),
        rate: new Prisma.Decimal(rate),
        freeShippingThreshold: freeShippingThreshold ? new Prisma.Decimal(freeShippingThreshold) : null,
        estimatedDays: estimatedDays.trim(),
        isActive,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: adminId || null,
        action: "SHIPPING_ZONE_CREATE",
        entityType: "ShippingZone",
        entityId: created.id,
        newState: { name: created.name, rate: created.rate, regions: created.regions },
      },
    });

    return created;
  }

  /**
   * Deletes a shipping zone.
   */
  static async deleteShippingZone(zoneId: string, adminId?: string) {
    const zone = await prisma.shippingZone.findUnique({ where: { id: zoneId } });
    if (!zone) throw new NotFoundError("Shipping zone not found.");

    await prisma.shippingZone.delete({ where: { id: zoneId } });

    await prisma.auditLog.create({
      data: {
        userId: adminId || null,
        action: "SHIPPING_ZONE_DELETE",
        entityType: "ShippingZone",
        entityId: zoneId,
        previousState: { name: zone.name, rate: zone.rate, regions: zone.regions },
      },
    });

    return { success: true };
  }
}
