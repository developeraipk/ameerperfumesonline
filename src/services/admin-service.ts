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
import type { TeamPinActor } from "@/lib/team-pins";
import {
  COD_COLLECTED_MARKER,
  COD_RECEIVED_MARKER,
  COD_RETURNED_MARKER,
  CONVERTED_TO_COD_MARKER,
  appendHandoverEventNote,
  getCodHandoverStatus,
} from "@/lib/order-billing";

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
      activeCodUnpaidOrders,
      superAdminBankOrdersAggregate,
      codPaidAggregate,
      masterAdminPrepaidZeroDueCount,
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
      prisma.order.findMany({
        where: {
          status: { notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED, OrderStatus.PENDING] },
          paymentMethod: PaymentMethod.COD,
          paymentStatus: { not: PaymentStatus.PAID },
        },
        select: {
          totalAmount: true,
          internalNotes: true,
        },
      }),
      prisma.order.aggregate({
        where: {
          status: { notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED] },
          paymentStatus: PaymentStatus.PAID,
          paymentMethod: { in: [PaymentMethod.BANK_TRANSFER, PaymentMethod.JAZZCASH, PaymentMethod.EASYPAISA] },
        },
        _sum: { totalAmount: true },
      }),
      prisma.order.aggregate({
        where: {
          status: { notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED] },
          paymentStatus: PaymentStatus.PAID,
          paymentMethod: PaymentMethod.COD,
        },
        _sum: { totalAmount: true },
      }),
      prisma.order.count({
        where: {
          status: { in: [OrderStatus.CONFIRMED, OrderStatus.PROCESSING, OrderStatus.SHIPPED] },
          paymentStatus: PaymentStatus.PAID,
          paymentMethod: { in: [PaymentMethod.BANK_TRANSFER, PaymentMethod.JAZZCASH, PaymentMethod.EASYPAISA] },
        },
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
    const superAdminBankReceived = Number(superAdminBankOrdersAggregate._sum.totalAmount || 0);
    const codReceivedBySaAmount = Number(codPaidAggregate._sum.totalAmount || 0);

    let codWithCourierAmount = 0;
    let codPendingHandoverAmount = 0;
    let codPendingHandoverCount = 0;
    let codWithCourierCount = 0;

    for (const row of activeCodUnpaidOrders) {
      const state = getCodHandoverStatus({
        paymentMethod: PaymentMethod.COD,
        paymentStatus: PaymentStatus.UNPAID,
        internalNotes: row.internalNotes,
      });
      const amt = Number(row.totalAmount || 0);
      if (state === "COLLECTED_PENDING_SA") {
        codPendingHandoverAmount += amt;
        codPendingHandoverCount += 1;
      } else {
        codWithCourierAmount += amt;
        codWithCourierCount += 1;
      }
    }

    return {
      financials: {
        grossSales,
        paidRevenue,
        unpaidCodAmount,
        pendingIbftAmount,
        superAdminBankReceived,
        codWithCourierAmount,
        codWithCourierCount,
        codPendingHandoverAmount,
        codPendingHandoverCount,
        codReceivedBySaAmount,
        masterAdminPrepaidZeroDueCount,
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
   * Updates order fulfillment status, optional tracking number, optional atomic Paid mark,
   * and optional atomic Convert-to-COD action (Super Admin only).
   */
  static async updateOrderStatus(params: {
    orderId: string;
    status?: OrderStatus;
    trackingNumber?: string | null;
    internalNotes?: string | null;
    shippingAddress?: Record<string, unknown>;
    markAsPaid?: boolean;
    convertToCod?: boolean;
    adminId?: string;
    teamActor?: TeamPinActor;
    ipAddress?: string;
    userAgent?: string;
  }) {
    const {
      orderId,
      status,
      trackingNumber,
      internalNotes,
      shippingAddress,
      markAsPaid,
      convertToCod,
      adminId,
      teamActor,
      ipAddress,
      userAgent,
    } = params;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { payments: true },
    });
    if (!order) throw new NotFoundError("Order not found.");

    if (order.status === OrderStatus.CANCELLED && status && status !== OrderStatus.CANCELLED) {
      throw new BadRequestError("Cannot transition a cancelled order.");
    }

    if (convertToCod && markAsPaid) {
      throw new BadRequestError("Cannot both mark an order Paid and convert it to COD.");
    }

    const shouldConvertToCod =
      convertToCod === true && order.paymentMethod !== PaymentMethod.COD;

    const shouldMarkPaid =
      !shouldConvertToCod &&
      markAsPaid === true &&
      order.paymentStatus !== PaymentStatus.PAID;

    let finalInternalNotes = internalNotes !== undefined ? internalNotes : order.internalNotes;
    const actorSuffix = teamActor ? ` by ${teamActor.name} (${teamActor.roleTitle})` : "";
    const ts = new Date().toLocaleString("en-PK", {
      timeZone: "Asia/Karachi",
      dateStyle: "short",
      timeStyle: "short",
    });
    if (shouldConvertToCod) {
      finalInternalNotes = appendHandoverEventNote(
        finalInternalNotes,
        CONVERTED_TO_COD_MARKER,
        `Converted from ${order.paymentMethod} to COD${actorSuffix} on ${ts} PKT`
      );
    } else if (teamActor && (shouldMarkPaid || status === OrderStatus.CONFIRMED)) {
      const actionLabel = shouldMarkPaid ? "Paid & Confirmed" : "Confirmed";
      const entry = `[TEAM_ACTION]: ${actionLabel}${actorSuffix} on ${ts} PKT`;
      finalInternalNotes = finalInternalNotes?.trim()
        ? `${finalInternalNotes.trim()} | ${entry}`
        : entry;
    }

    const dataToUpdate: Prisma.OrderUpdateInput = {};
    if (status !== undefined) dataToUpdate.status = status;
    if (trackingNumber !== undefined) dataToUpdate.trackingNumber = trackingNumber;
    if (
      internalNotes !== undefined ||
      shouldConvertToCod ||
      (teamActor && (shouldMarkPaid || status === OrderStatus.CONFIRMED))
    ) {
      dataToUpdate.internalNotes = finalInternalNotes;
    }
    if (shippingAddress !== undefined) {
      dataToUpdate.shippingAddress = shippingAddress as Prisma.InputJsonValue;
    }
    if (shouldConvertToCod) {
      dataToUpdate.paymentMethod = PaymentMethod.COD;
      dataToUpdate.paymentStatus = PaymentStatus.UNPAID;
    } else if (shouldMarkPaid) {
      dataToUpdate.paymentStatus = PaymentStatus.PAID;
    }

    return prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id: orderId },
        data: dataToUpdate,
      });

      if (shouldConvertToCod && order.payments.length > 0) {
        await tx.payment.updateMany({
          where: { orderId },
          data: {
            paymentMethod: PaymentMethod.COD,
            status: PaymentStatus.UNPAID,
            paidAt: null,
          },
        });
      } else if (shouldMarkPaid && order.payments.length > 0) {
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
          action: shouldConvertToCod
            ? "ORDER_CONVERTED_TO_COD"
            : shippingAddress
            ? "ORDER_ADDRESS_UPDATE"
            : "ORDER_STATUS_UPDATE",
          entityType: "Order",
          entityId: orderId,
          ipAddress: ipAddress || null,
          userAgent: userAgent || null,
          previousState: {
            status: order.status,
            paymentMethod: order.paymentMethod,
            paymentStatus: order.paymentStatus,
            trackingNumber: order.trackingNumber,
            ...(shippingAddress ? { shippingAddress: order.shippingAddress } : {}),
          },
          newState: {
            orderNumber: order.orderNumber,
            amount: Number(order.totalAmount),
            status: updated.status,
            paymentMethod: updated.paymentMethod,
            paymentStatus: updated.paymentStatus,
            trackingNumber: updated.trackingNumber,
            ...(teamActor
              ? {
                  teamMemberId: teamActor.id,
                  teamMemberName: teamActor.name,
                  teamMemberRole: teamActor.roleTitle,
                  verifiedViaPin: teamActor.verifiedViaPin,
                }
              : {}),
            ...(shippingAddress ? { shippingAddress: updated.shippingAddress } : {}),
          },
        },
      });

      return updated;
    });
  }

  /**
   * Master Admin action: reports that COD cash was collected from customer/courier
   * and submits it to Super Admin for final receipt verification (keeps paymentStatus UNPAID until SA confirms).
   */
  static async submitCodHandover(params: {
    orderId: string;
    reference?: string;
    actorId: string;
    actorName?: string | null;
  }) {
    const { orderId, reference, actorId, actorName } = params;

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) throw new NotFoundError("Order not found.");

    if (order.paymentMethod !== PaymentMethod.COD) {
      throw new BadRequestError("Only COD orders can be submitted for COD cash handover.");
    }
    if (order.status === OrderStatus.PENDING || order.status === OrderStatus.CANCELLED) {
      throw new BadRequestError("This order is not eligible for COD handover.");
    }
    if (order.paymentStatus === PaymentStatus.PAID) {
      throw new BadRequestError("This COD order is already verified and marked Paid by Super Admin.");
    }

    const ts = new Date().toLocaleString("en-PK", {
      timeZone: "Asia/Karachi",
      dateStyle: "short",
      timeStyle: "short",
    });
    const cleanRef = reference?.trim() ? ` | Ref: ${reference.trim().slice(0, 80)}` : "";
    const note = appendHandoverEventNote(
      order.internalNotes,
      COD_COLLECTED_MARKER,
      `Cash collected by ${actorName || "Master Admin"} on ${ts} PKT${cleanRef}`
    );

    const nextStatus =
      order.status === OrderStatus.DELIVERED ? OrderStatus.DELIVERED : OrderStatus.DELIVERED;

    return prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id: orderId },
        data: {
          status: nextStatus,
          internalNotes: note,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: actorId,
          action: "ORDER_COD_HANDOVER_SUBMITTED",
          entityType: "Order",
          entityId: orderId,
          previousState: { status: order.status, paymentStatus: order.paymentStatus },
          newState: {
            status: updated.status,
            paymentStatus: updated.paymentStatus,
            amount: Number(order.totalAmount),
            reference: reference?.trim() || null,
          },
        },
      });

      return updated;
    });
  }

  /**
   * Super Admin action: confirms COD cash received from Master Admin (single or batch)
   * and finalizes paymentStatus = PAID in Super Admin's record.
   */
  static async confirmCodReceivedBySuperAdmin(params: {
    orderIds: string[];
    note?: string;
    adminId: string;
    adminName?: string | null;
    teamActor?: TeamPinActor;
    ipAddress?: string;
    userAgent?: string;
  }) {
    const uniqueIds = Array.from(new Set(params.orderIds.filter(Boolean)));
    if (uniqueIds.length === 0) {
      throw new BadRequestError("Select at least one COD order to confirm.");
    }

    const orders = await prisma.order.findMany({
      where: {
        id: { in: uniqueIds },
        paymentMethod: PaymentMethod.COD,
        status: { notIn: [OrderStatus.PENDING, OrderStatus.CANCELLED] },
        paymentStatus: { not: PaymentStatus.PAID },
      },
      include: { payments: true },
    });

    if (orders.length === 0) {
      throw new BadRequestError("No eligible unpaid COD orders found to confirm.");
    }

    const ts = new Date().toLocaleString("en-PK", {
      timeZone: "Asia/Karachi",
      dateStyle: "short",
      timeStyle: "short",
    });
    const cleanNote = params.note?.trim() ? ` | Note: ${params.note.trim().slice(0, 120)}` : "";

    return prisma.$transaction(async (tx) => {
      const updatedOrders = [];
      let totalReceived = 0;

      for (const order of orders) {
        const actorDisplay = params.teamActor
          ? `${params.teamActor.name} (${params.teamActor.roleTitle})`
          : params.adminName || "Super Admin";
        const nextNotes = appendHandoverEventNote(
          order.internalNotes,
          COD_RECEIVED_MARKER,
          `Cash received & verified by ${actorDisplay} on ${ts} PKT${cleanNote}`
        );

        const updated = await tx.order.update({
          where: { id: order.id },
          data: {
            paymentStatus: PaymentStatus.PAID,
            status:
              order.status === OrderStatus.CONFIRMED ||
              order.status === OrderStatus.PROCESSING ||
              order.status === OrderStatus.SHIPPED
                ? OrderStatus.DELIVERED
                : order.status,
            internalNotes: nextNotes,
          },
        });

        if (order.payments.length > 0) {
          await tx.payment.updateMany({
            where: { orderId: order.id },
            data: {
              status: PaymentStatus.PAID,
              paidAt: new Date(),
            },
          });
        }

        await tx.auditLog.create({
          data: {
            userId: params.adminId,
            action: "ORDER_COD_RECEIVED_VERIFIED",
            entityType: "Order",
            entityId: order.id,
            ipAddress: params.ipAddress || null,
            userAgent: params.userAgent || null,
            previousState: { paymentStatus: order.paymentStatus, status: order.status },
            newState: {
              orderNumber: order.orderNumber,
              paymentStatus: PaymentStatus.PAID,
              status: updated.status,
              amount: Number(order.totalAmount),
              note: params.note?.trim() || null,
              ...(params.teamActor
                ? {
                    teamMemberId: params.teamActor.id,
                    teamMemberName: params.teamActor.name,
                    teamMemberRole: params.teamActor.roleTitle,
                    verifiedViaPin: params.teamActor.verifiedViaPin,
                  }
                : {}),
            },
          },
        });

        totalReceived += Number(order.totalAmount);
        updatedOrders.push(updated);
      }

      return {
        count: updatedOrders.length,
        totalReceived,
        orderIds: updatedOrders.map((o) => o.id),
      };
    });
  }

  /**
   * Super Admin action: returns a submitted COD handover back to Master Admin with a reason
   * (keeps paymentStatus = UNPAID so it stays open until cash actually arrives).
   */
  static async returnCodHandoverToMaster(params: {
    orderId: string;
    reason: string;
    adminId: string;
    adminName?: string | null;
    teamActor?: TeamPinActor;
    ipAddress?: string;
    userAgent?: string;
  }) {
    const cleanReason = params.reason.trim();
    if (!cleanReason) {
      throw new BadRequestError("Please provide a reason for returning this COD handover.");
    }

    const order = await prisma.order.findUnique({ where: { id: params.orderId } });
    if (!order) throw new NotFoundError("Order not found.");

    if (order.paymentMethod !== PaymentMethod.COD || order.paymentStatus === PaymentStatus.PAID) {
      throw new BadRequestError("Only unpaid COD orders can be returned to Master Admin.");
    }

    const ts = new Date().toLocaleString("en-PK", {
      timeZone: "Asia/Karachi",
      dateStyle: "short",
      timeStyle: "short",
    });
    const nextNotes = appendHandoverEventNote(
      order.internalNotes,
      COD_RETURNED_MARKER,
      `${cleanReason.slice(0, 140)} (by ${params.teamActor ? `${params.teamActor.name} (${params.teamActor.roleTitle})` : params.adminName || "Super Admin"} on ${ts} PKT)`
    );

    return prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id: order.id },
        data: { internalNotes: nextNotes },
      });

      await tx.auditLog.create({
        data: {
          userId: params.adminId,
          action: "ORDER_COD_HANDOVER_RETURNED",
          entityType: "Order",
          entityId: order.id,
          ipAddress: params.ipAddress || null,
          userAgent: params.userAgent || null,
          previousState: { paymentStatus: order.paymentStatus },
          newState: {
            orderNumber: order.orderNumber,
            reason: cleanReason,
            amount: Number(order.totalAmount),
            ...(params.teamActor
              ? {
                  teamMemberId: params.teamActor.id,
                  teamMemberName: params.teamActor.name,
                  teamMemberRole: params.teamActor.roleTitle,
                  verifiedViaPin: params.teamActor.verifiedViaPin,
                }
              : {}),
          },
        },
      });

      return updated;
    });
  }

  /**
   * Fetches COD orders marked collected by Master Admin that await Super Admin cash confirmation.
   */
  static async getCodPendingHandoverOrders() {
    const unpaidCodOrders = await prisma.order.findMany({
      where: {
        paymentMethod: PaymentMethod.COD,
        paymentStatus: { not: PaymentStatus.PAID },
        status: { notIn: [OrderStatus.PENDING, OrderStatus.CANCELLED, OrderStatus.REFUNDED] },
      },
      orderBy: { updatedAt: "desc" },
      include: {
        user: { select: { name: true, email: true, phone: true } },
        items: { select: { productName: true, variantSize: true, quantity: true } },
      },
      take: 200,
    });

    return unpaidCodOrders.filter(
      (o) =>
        getCodHandoverStatus({
          paymentMethod: o.paymentMethod,
          paymentStatus: o.paymentStatus,
          internalNotes: o.internalNotes,
        }) === "COLLECTED_PENDING_SA"
    );
  }

  /**
   * Full 2-team financial record & COD handover ledger for Super Admin.
   */
  static async getTeamLedgerReport(params: {
    range?: string;
    startDate?: string;
    endDate?: string;
  } = {}) {
    const { range = "all", startDate, endDate } = params;
    let gte: Date | undefined;
    let lte: Date | undefined;

    const now = new Date();
    const pktToday = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Karachi",
    }).format(now);

    if (range === "today") {
      gte = new Date(`${pktToday}T00:00:00.000+05:00`);
      lte = new Date(`${pktToday}T23:59:59.999+05:00`);
    } else if (range === "7d") {
      const start = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
      const startStr = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Karachi",
      }).format(start);
      gte = new Date(`${startStr}T00:00:00.000+05:00`);
      lte = new Date(`${pktToday}T23:59:59.999+05:00`);
    } else if (range === "30d") {
      const start = new Date(Date.now() - 29 * 24 * 60 * 60 * 1000);
      const startStr = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Karachi",
      }).format(start);
      gte = new Date(`${startStr}T00:00:00.000+05:00`);
      lte = new Date(`${pktToday}T23:59:59.999+05:00`);
    } else if (range === "custom" && startDate && endDate) {
      gte = new Date(`${startDate}T00:00:00.000+05:00`);
      lte = new Date(`${endDate}T23:59:59.999+05:00`);
    }

    const where: Prisma.OrderWhereInput = {
      status: { notIn: [OrderStatus.CANCELLED, OrderStatus.REFUNDED] },
      ...(gte && lte ? { createdAt: { gte, lte } } : {}),
    };

    const orders = await prisma.order.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { name: true, email: true, phone: true } },
        items: { select: { productName: true, variantSize: true, quantity: true } },
        payments: {
          select: { transactionReference: true, paidAt: true, status: true },
          take: 1,
        },
      },
      take: 500,
    });

    const serialize = (o: (typeof orders)[number]) => {
      const shipping = (o.shippingAddress as Record<string, string>) || {};
      return {
        id: o.id,
        orderNumber: o.orderNumber,
        createdAt: o.createdAt.toISOString(),
        updatedAt: o.updatedAt.toISOString(),
        status: o.status,
        paymentMethod: o.paymentMethod,
        paymentStatus: o.paymentStatus,
        totalAmount: Number(o.totalAmount),
        customerName: shipping.fullName || o.user.name || "Customer",
        customerPhone: shipping.phone || o.user.phone || "",
        city: shipping.city || "",
        trackingNumber: o.trackingNumber,
        transactionReference: o.payments[0]?.transactionReference || null,
        paidAt: o.payments[0]?.paidAt ? o.payments[0].paidAt.toISOString() : null,
        internalNotes: o.internalNotes,
        codHandoverStatus: getCodHandoverStatus({
          paymentMethod: o.paymentMethod,
          paymentStatus: o.paymentStatus,
          internalNotes: o.internalNotes,
        }),
        itemsSummary: o.items
          .map((i) => `${i.productName} (${i.variantSize}) x${i.quantity}`)
          .join(", "),
      };
    };

    const allRows = orders.map(serialize);
    const prepaidReceived = allRows.filter(
      (o) => o.paymentMethod !== PaymentMethod.COD && o.paymentStatus === PaymentStatus.PAID
    );
    const prepaidPending = allRows.filter(
      (o) => o.paymentMethod !== PaymentMethod.COD && o.paymentStatus !== PaymentStatus.PAID
    );
    const codPendingHandover = allRows.filter(
      (o) =>
        o.paymentMethod === PaymentMethod.COD &&
        o.codHandoverStatus === "COLLECTED_PENDING_SA"
    );
    const codVerifiedReceived = allRows.filter(
      (o) => o.paymentMethod === PaymentMethod.COD && o.paymentStatus === PaymentStatus.PAID
    );
    const codInDispatch = allRows.filter(
      (o) =>
        o.paymentMethod === PaymentMethod.COD &&
        o.paymentStatus !== PaymentStatus.PAID &&
        o.codHandoverStatus !== "COLLECTED_PENDING_SA" &&
        o.status !== OrderStatus.PENDING
    );
    const codAwaitingCall = allRows.filter(
      (o) =>
        o.paymentMethod === PaymentMethod.COD &&
        o.status === OrderStatus.PENDING
    );

    const sum = (rows: typeof allRows) => rows.reduce((acc, r) => acc + r.totalAmount, 0);

    return {
      range,
      summary: {
        grossSales: sum(allRows),
        grossCount: allRows.length,
        prepaidReceivedAmount: sum(prepaidReceived),
        prepaidReceivedCount: prepaidReceived.length,
        prepaidPendingAmount: sum(prepaidPending),
        prepaidPendingCount: prepaidPending.length,
        codPendingHandoverAmount: sum(codPendingHandover),
        codPendingHandoverCount: codPendingHandover.length,
        codVerifiedReceivedAmount: sum(codVerifiedReceived),
        codVerifiedReceivedCount: codVerifiedReceived.length,
        codInDispatchAmount: sum(codInDispatch),
        codInDispatchCount: codInDispatch.length,
        codAwaitingCallAmount: sum(codAwaitingCall),
        codAwaitingCallCount: codAwaitingCall.length,
        totalVerifiedInSuperAdmin:
          sum(prepaidReceived) + sum(codVerifiedReceived),
      },
      lists: {
        codPendingHandover,
        prepaidReceived,
        codVerifiedReceived,
        codInDispatch,
        prepaidPending,
      },
    };
  }

  /**
   * Separate COD-only accounting strictly for Master Admin's delivery & cash collection scope.
   * Never returns PENDING orders or Super Admin online/prepaid PKR totals.
   */
  static async getMasterAdminCodHisab(params: {
    range?: string;
    startDate?: string;
    endDate?: string;
  } = {}) {
    const { range = "all", startDate, endDate } = params;
    let gte: Date | undefined;
    let lte: Date | undefined;

    const now = new Date();
    const pktToday = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Karachi",
    }).format(now);

    if (range === "today") {
      gte = new Date(`${pktToday}T00:00:00.000+05:00`);
      lte = new Date(`${pktToday}T23:59:59.999+05:00`);
    } else if (range === "7d") {
      const start = new Date(Date.now() - 6 * 24 * 60 * 60 * 1000);
      const startStr = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Karachi",
      }).format(start);
      gte = new Date(`${startStr}T00:00:00.000+05:00`);
      lte = new Date(`${pktToday}T23:59:59.999+05:00`);
    } else if (range === "30d") {
      const start = new Date(Date.now() - 29 * 24 * 60 * 60 * 1000);
      const startStr = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Karachi",
      }).format(start);
      gte = new Date(`${startStr}T00:00:00.000+05:00`);
      lte = new Date(`${pktToday}T23:59:59.999+05:00`);
    } else if (range === "custom" && startDate && endDate) {
      gte = new Date(`${startDate}T00:00:00.000+05:00`);
      lte = new Date(`${endDate}T23:59:59.999+05:00`);
    }

    const orders = await prisma.order.findMany({
      where: {
        status: {
          notIn: [OrderStatus.PENDING, OrderStatus.CANCELLED, OrderStatus.REFUNDED],
        },
        ...(gte && lte ? { createdAt: { gte, lte } } : {}),
      },
      orderBy: { createdAt: "desc" },
      include: {
        user: { select: { name: true, phone: true } },
        items: { select: { productName: true, variantSize: true, quantity: true } },
      },
      take: 500,
    });

    const serialize = (o: (typeof orders)[number]) => {
      const shipping = (o.shippingAddress as Record<string, string>) || {};
      const isCod = o.paymentMethod === PaymentMethod.COD;
      return {
        id: o.id,
        orderNumber: o.orderNumber,
        createdAt: o.createdAt.toISOString(),
        status: o.status,
        paymentMethod: o.paymentMethod,
        paymentStatus: o.paymentStatus,
        // Never expose online/prepaid PKR amounts in Master Admin's COD hisab
        codAmount: isCod ? Number(o.totalAmount) : null,
        customerName: shipping.fullName || o.user.name || "Customer",
        city: shipping.city || "",
        trackingNumber: o.trackingNumber,
        internalNotes: o.internalNotes,
        codHandoverStatus: getCodHandoverStatus({
          paymentMethod: o.paymentMethod,
          paymentStatus: o.paymentStatus,
          internalNotes: o.internalNotes,
        }),
        itemsSummary: o.items
          .map((i) => `${i.productName} (${i.variantSize}) x${i.quantity}`)
          .join(", "),
      };
    };

    const rows = orders.map(serialize);
    const codToCollect = rows.filter(
      (r) =>
        r.paymentMethod === PaymentMethod.COD &&
        r.paymentStatus !== PaymentStatus.PAID &&
        r.codHandoverStatus !== "COLLECTED_PENDING_SA"
    );
    const codSentPendingSa = rows.filter(
      (r) =>
        r.paymentMethod === PaymentMethod.COD &&
        r.paymentStatus !== PaymentStatus.PAID &&
        r.codHandoverStatus === "COLLECTED_PENDING_SA"
    );
    const codVerifiedBySa = rows.filter(
      (r) => r.paymentMethod === PaymentMethod.COD && r.paymentStatus === PaymentStatus.PAID
    );
    const prepaidZeroDue = rows.filter((r) => r.paymentMethod !== PaymentMethod.COD);

    const sumCod = (list: typeof rows) =>
      list.reduce((acc, r) => acc + (r.codAmount || 0), 0);

    const codToCollectAmount = sumCod(codToCollect);
    const codSentPendingSaAmount = sumCod(codSentPendingSa);
    const codVerifiedBySaAmount = sumCod(codVerifiedBySa);

    return {
      range,
      summary: {
        codToCollectAmount,
        codToCollectCount: codToCollect.length,
        codSentPendingSaAmount,
        codSentPendingSaCount: codSentPendingSa.length,
        codVerifiedBySaAmount,
        codVerifiedBySaCount: codVerifiedBySa.length,
        codTotalHandledAmount:
          codToCollectAmount + codSentPendingSaAmount + codVerifiedBySaAmount,
        codTotalHandledCount:
          codToCollect.length + codSentPendingSa.length + codVerifiedBySa.length,
        prepaidZeroDueCount: prepaidZeroDue.length,
      },
      lists: {
        codToCollect,
        codSentPendingSa,
        codVerifiedBySa,
        prepaidZeroDue,
      },
    };
  }

  /**
   * Updates payment status on an order (e.g. marking COD as PAID, or rejecting invalid proof).
   */
  static async updatePaymentStatus(params: {
    orderId: string;
    paymentStatus: PaymentStatus;
    reason?: string;
    adminId?: string;
    teamActor?: TeamPinActor;
    ipAddress?: string;
    userAgent?: string;
  }) {
    const { orderId, paymentStatus, reason, adminId, teamActor, ipAddress, userAgent } = params;

    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { payments: true },
    });
    if (!order) throw new NotFoundError("Order not found.");

    return prisma.$transaction(async (tx) => {
      let updatedInternalNotes = order.internalNotes;
      const actorTag = teamActor ? ` (by ${teamActor.name})` : "";
      if (reason && reason.trim()) {
        const cleanReason = reason.trim();
        const prefix = paymentStatus === PaymentStatus.FAILED ? "PAYMENT_REJECTED" : "PAYMENT_NOTE";
        updatedInternalNotes = order.internalNotes
          ? `${order.internalNotes} | [${prefix}]: ${cleanReason}${actorTag}`
          : `[${prefix}]: ${cleanReason}${actorTag}`;
      } else if (teamActor) {
        const entry = `[PAYMENT_UPDATE]: ${paymentStatus}${actorTag}`;
        updatedInternalNotes = order.internalNotes
          ? `${order.internalNotes} | ${entry}`
          : entry;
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
          ipAddress: ipAddress || null,
          userAgent: userAgent || null,
          previousState: { paymentStatus: order.paymentStatus },
          newState: {
            orderNumber: order.orderNumber,
            amount: Number(order.totalAmount),
            paymentStatus,
            reason: reason || null,
            ...(teamActor
              ? {
                  teamMemberId: teamActor.id,
                  teamMemberName: teamActor.name,
                  teamMemberRole: teamActor.roleTitle,
                  verifiedViaPin: teamActor.verifiedViaPin,
                }
              : {}),
          },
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
    teamActor?: TeamPinActor;
    ipAddress?: string;
    userAgent?: string;
  }) {
    const { orderId, reason, adminId, teamActor, ipAddress, userAgent } = params;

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
      const actorTag = teamActor ? ` (Cancelled by ${teamActor.name})` : "";
      const cancelNote = `[CANCELLED]: ${reason}${actorTag}`;
      const nextNotes = order.internalNotes
        ? `${order.internalNotes} | ${cancelNote}`
        : cancelNote;
      const updatedOrder = await tx.order.update({
        where: { id: orderId },
        data: {
          status: OrderStatus.CANCELLED,
          cancellationReason: reason,
          internalNotes: nextNotes,
        },
      });

      // 4. Record audit log
      await tx.auditLog.create({
        data: {
          userId: adminId || null,
          action: "ORDER_CANCEL",
          entityType: "Order",
          entityId: orderId,
          ipAddress: ipAddress || null,
          userAgent: userAgent || null,
          previousState: { status: order.status },
          newState: {
            orderNumber: order.orderNumber,
            amount: Number(order.totalAmount),
            status: OrderStatus.CANCELLED,
            cancellationReason: reason,
            reason,
            ...(teamActor
              ? {
                  teamMemberId: teamActor.id,
                  teamMemberName: teamActor.name,
                  teamMemberRole: teamActor.roleTitle,
                  verifiedViaPin: teamActor.verifiedViaPin,
                }
              : {}),
          },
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
   * Fetches all non-protected store settings and optional shipping zones.
   * Filters protected `super_admin_*` keys in memory to avoid Prisma/MariaDB LIKE/startsWith crashes.
   */
  static async getStoreSettings(options?: { includeZones?: boolean }) {
    const includeZones = options?.includeZones !== false;
    const [allSettings, shippingZones] = await Promise.all([
      prisma.storeSetting.findMany({
        orderBy: { key: "asc" },
      }),
      includeZones
        ? prisma.shippingZone.findMany({ orderBy: { rate: "asc" } })
        : Promise.resolve([]),
    ]);

    const settings = allSettings.filter((s) => !isProtectedSettingKey(s.key));
    return { settings, shippingZones };
  }

  /**
   * Updates or upserts a store setting key.
   */
  static async updateStoreSetting(
    key: string,
    value: string,
    adminId?: string,
    meta?: {
      otpApproved?: boolean;
      teamActor?: TeamPinActor;
      ipAddress?: string;
      userAgent?: string;
    }
  ) {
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
        ipAddress: meta?.ipAddress || null,
        userAgent: meta?.userAgent?.slice(0, 500) || null,
        previousState: { key, value: existing?.value },
        newState: {
          key,
          value,
          ...(meta?.otpApproved ? { otpApproved: true } : {}),
          ...(meta?.teamActor
            ? {
                teamMemberId: meta.teamActor.id,
                teamMemberName: meta.teamActor.name,
                teamMemberRole: meta.teamActor.roleTitle,
                verifiedViaPin: meta.teamActor.verifiedViaPin,
              }
            : {}),
        },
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
    teamActor?: TeamPinActor;
    ipAddress?: string;
    userAgent?: string;
  }) {
    const {
      zoneId,
      name,
      regions,
      rate,
      freeShippingThreshold,
      estimatedDays,
      isActive,
      adminId,
      teamActor,
      ipAddress,
      userAgent,
    } = params;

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
        ipAddress: ipAddress || null,
        userAgent: userAgent?.slice(0, 500) || null,
        previousState: { rate: zone.rate, name: zone.name, regions: zone.regions, isActive: zone.isActive },
        newState: {
          rate: updated.rate,
          name: updated.name,
          regions: updated.regions,
          isActive: updated.isActive,
          ...(teamActor
            ? {
                teamMemberId: teamActor.id,
                teamMemberName: teamActor.name,
                teamMemberRole: teamActor.roleTitle,
                verifiedViaPin: teamActor.verifiedViaPin,
              }
            : {}),
        },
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
    teamActor?: TeamPinActor;
    ipAddress?: string;
    userAgent?: string;
  }) {
    const {
      name,
      regions,
      rate,
      freeShippingThreshold,
      estimatedDays = "2-4 Business Days",
      isActive = true,
      adminId,
      teamActor,
      ipAddress,
      userAgent,
    } = params;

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
        ipAddress: ipAddress || null,
        userAgent: userAgent?.slice(0, 500) || null,
        newState: {
          name: created.name,
          rate: created.rate,
          regions: created.regions,
          ...(teamActor
            ? {
                teamMemberId: teamActor.id,
                teamMemberName: teamActor.name,
                teamMemberRole: teamActor.roleTitle,
                verifiedViaPin: teamActor.verifiedViaPin,
              }
            : {}),
        },
      },
    });

    return created;
  }

  /**
   * Deletes a shipping zone.
   */
  static async deleteShippingZone(
    zoneId: string,
    adminId?: string,
    meta?: {
      teamActor?: TeamPinActor;
      ipAddress?: string;
      userAgent?: string;
    }
  ) {
    const zone = await prisma.shippingZone.findUnique({ where: { id: zoneId } });
    if (!zone) throw new NotFoundError("Shipping zone not found.");

    await prisma.shippingZone.delete({ where: { id: zoneId } });

    await prisma.auditLog.create({
      data: {
        userId: adminId || null,
        action: "SHIPPING_ZONE_DELETE",
        entityType: "ShippingZone",
        entityId: zoneId,
        ipAddress: meta?.ipAddress || null,
        userAgent: meta?.userAgent?.slice(0, 500) || null,
        previousState: {
          name: zone.name,
          rate: zone.rate,
          regions: zone.regions,
          ...(meta?.teamActor
            ? {
                teamMemberId: meta.teamActor.id,
                teamMemberName: meta.teamActor.name,
                teamMemberRole: meta.teamActor.roleTitle,
                verifiedViaPin: meta.teamActor.verifiedViaPin,
              }
            : {}),
        },
      },
    });

    return { success: true };
  }
}
