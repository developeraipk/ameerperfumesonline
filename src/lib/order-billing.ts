export interface OrderBillingSummary {
  orderTotal: number;
  amountPaid: number;
  amountDue: number;
  isPaid: boolean;
  isCod: boolean;
  isPrepaid: boolean;
  isRejected: boolean;
  methodLabel: string;
  dueLabel: string;
  shortDueLabel: string;
  paymentHeadline: string;
}

export function formatPaymentMethodLabel(method: string): string {
  switch (method) {
    case "COD":
      return "Cash on Delivery";
    case "BANK_TRANSFER":
      return "Bank Transfer";
    case "JAZZCASH":
      return "JazzCash";
    case "EASYPAISA":
      return "Easypaisa";
    default:
      return method.replace(/_/g, " ");
  }
}

/**
 * Single source of truth for bill / invoice / dispatch payable amount.
 * - If paymentStatus === "PAID" -> amountDue is strictly 0 (Rs. 0 to collect).
 * - Otherwise (COD / UNPAID / PENDING / FAILED) -> amountDue equals orderTotal.
 */
export function getOrderBillingSummary(input: {
  paymentMethod: string;
  paymentStatus: string;
  totalAmount: number | { toString(): string };
}): OrderBillingSummary {
  const orderTotal = Math.max(0, Number(input.totalAmount) || 0);
  const isPaid = input.paymentStatus === "PAID";
  const isCod = input.paymentMethod === "COD";
  const isPrepaid = !isCod;
  const isRejected = input.paymentStatus === "FAILED";
  const methodLabel = formatPaymentMethodLabel(input.paymentMethod);

  if (isPaid) {
    return {
      orderTotal,
      amountPaid: orderTotal,
      amountDue: 0,
      isPaid: true,
      isCod,
      isPrepaid,
      isRejected: false,
      methodLabel,
      dueLabel: "Payable on Delivery (Already Paid)",
      shortDueLabel: "Due: Rs. 0",
      paymentHeadline: "PAID IN FULL — Collect Rs. 0",
    };
  }

  if (isCod) {
    return {
      orderTotal,
      amountPaid: 0,
      amountDue: orderTotal,
      isPaid: false,
      isCod: true,
      isPrepaid: false,
      isRejected,
      methodLabel,
      dueLabel: "Cash to Collect (COD)",
      shortDueLabel: "Collect (COD)",
      paymentHeadline: "COD — Collect Cash on Delivery",
    };
  }

  if (isRejected) {
    return {
      orderTotal,
      amountPaid: 0,
      amountDue: orderTotal,
      isPaid: false,
      isCod: false,
      isPrepaid: true,
      isRejected: true,
      methodLabel,
      dueLabel: "Balance Due (Payment Rejected)",
      shortDueLabel: "Payment Rejected",
      paymentHeadline: "Payment Proof Rejected — Do Not Mark Paid",
    };
  }

  return {
    orderTotal,
    amountPaid: 0,
    amountDue: orderTotal,
    isPaid: false,
    isCod: false,
    isPrepaid: true,
    isRejected: false,
    methodLabel,
    dueLabel: "Balance Due (Payment Pending)",
    shortDueLabel: "Unverified Prepaid",
    paymentHeadline: "Prepaid — Pending Verification",
  };
}

/**
 * Appends an operational note without overwriting existing prepaid TRX/receipt metadata.
 */
export function appendInternalNote(
  existing: string | null | undefined,
  entry: string
): string {
  const cleanEntry = entry.trim();
  const cleanExisting = (existing || "").trim();
  if (!cleanExisting) return cleanEntry;
  if (!cleanEntry) return cleanExisting;
  if (cleanExisting.includes(cleanEntry)) return cleanExisting;
  return `${cleanExisting} | ${cleanEntry}`;
}
