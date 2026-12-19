export const COD_COLLECTED_MARKER = "[COD_COLLECTED_PENDING_SA]";
export const COD_RETURNED_MARKER = "[COD_HANDOVER_RETURNED]";
export const COD_RECEIVED_MARKER = "[COD_RECEIVED_BY_SA]";
export const CONVERTED_TO_COD_MARKER = "[CONVERTED_TO_COD]";

export type CodHandoverStatus =
  | "NONE"
  | "PENDING_DELIVERY"
  | "COLLECTED_PENDING_SA"
  | "RETURNED_TO_MASTER"
  | "RECEIVED_BY_SA";

export interface OrderBillingSummary {
  orderTotal: number;
  amountPaid: number;
  amountDue: number;
  isPaid: boolean;
  isCod: boolean;
  isPrepaid: boolean;
  isRejected: boolean;
  codHandoverStatus: CodHandoverStatus;
  codHandoverNote: string | null;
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
 * Determines the latest COD handover state from order fields + append-only internalNotes markers.
 * Uses lastIndexOf so immutable history is preserved while current state is always accurate.
 */
export function getCodHandoverStatus(input: {
  paymentMethod: string;
  paymentStatus: string;
  internalNotes?: string | null;
}): CodHandoverStatus {
  if (input.paymentMethod !== "COD") {
    return "NONE";
  }

  if (input.paymentStatus === "PAID") {
    return "RECEIVED_BY_SA";
  }

  const notes = input.internalNotes || "";
  const idxCollected = notes.lastIndexOf(COD_COLLECTED_MARKER);
  const idxReturned = notes.lastIndexOf(COD_RETURNED_MARKER);
  const idxReceived = notes.lastIndexOf(COD_RECEIVED_MARKER);

  const latest = Math.max(idxCollected, idxReturned, idxReceived);
  if (latest === -1) {
    return "PENDING_DELIVERY";
  }

  if (latest === idxCollected) {
    return "COLLECTED_PENDING_SA";
  }
  if (latest === idxReturned) {
    return "RETURNED_TO_MASTER";
  }
  return "PENDING_DELIVERY";
}

/**
 * Extracts the latest COD handover marker detail text (e.g. reference, collector, or return reason).
 */
export function extractCodHandoverNote(
  internalNotes?: string | null
): string | null {
  const notes = internalNotes || "";
  const markers = [COD_COLLECTED_MARKER, COD_RETURNED_MARKER, COD_RECEIVED_MARKER];
  let bestIdx = -1;
  let bestMarker = "";

  for (const marker of markers) {
    const idx = notes.lastIndexOf(marker);
    if (idx > bestIdx) {
      bestIdx = idx;
      bestMarker = marker;
    }
  }

  if (bestIdx === -1) return null;
  const slice = notes.slice(bestIdx + bestMarker.length);
  const segment = slice.split("|")[0]?.replace(/^:\s*/, "").trim();
  return segment || null;
}

/**
 * Single source of truth for bill / invoice / dispatch payable amount & 2-team COD state.
 * - If paymentStatus === "PAID" -> amountDue is strictly 0 (Rs. 0 to collect).
 * - If COD is already collected by Master Admin (pending SA receipt) -> amountDue from customer is 0,
 *   while paymentStatus remains UNPAID until Super Admin confirms cash received.
 * - Otherwise -> amountDue equals orderTotal.
 */
export function getOrderBillingSummary(input: {
  paymentMethod: string;
  paymentStatus: string;
  totalAmount: number | { toString(): string };
  internalNotes?: string | null;
}): OrderBillingSummary {
  const orderTotal = Math.max(0, Number(input.totalAmount) || 0);
  const isPaid = input.paymentStatus === "PAID";
  const isCod = input.paymentMethod === "COD";
  const isPrepaid = !isCod;
  const isRejected = input.paymentStatus === "FAILED";
  const methodLabel = formatPaymentMethodLabel(input.paymentMethod);
  const codHandoverStatus = getCodHandoverStatus({
    paymentMethod: input.paymentMethod,
    paymentStatus: input.paymentStatus,
    internalNotes: input.internalNotes,
  });
  const codHandoverNote = extractCodHandoverNote(input.internalNotes);

  if (isPaid) {
    return {
      orderTotal,
      amountPaid: orderTotal,
      amountDue: 0,
      isPaid: true,
      isCod,
      isPrepaid,
      isRejected: false,
      codHandoverStatus,
      codHandoverNote,
      methodLabel,
      dueLabel: isCod
        ? "Payable on Delivery (COD Verified Paid)"
        : "Payable on Delivery (Already Paid)",
      shortDueLabel: "Due: Rs. 0",
      paymentHeadline: isCod
        ? "PAID — COD Received by Super Admin"
        : "PAID IN FULL — Collect Rs. 0",
    };
  }

  if (isCod) {
    if (codHandoverStatus === "COLLECTED_PENDING_SA") {
      return {
        orderTotal,
        amountPaid: orderTotal,
        amountDue: 0,
        isPaid: false,
        isCod: true,
        isPrepaid: false,
        isRejected: false,
        codHandoverStatus,
        codHandoverNote,
        methodLabel,
        dueLabel: "Cash Collected (Pending SA Receipt)",
        shortDueLabel: "Sent to SA",
        paymentHeadline: "COD Collected — Pending Super Admin Confirmation",
      };
    }

    if (codHandoverStatus === "RETURNED_TO_MASTER") {
      return {
        orderTotal,
        amountPaid: 0,
        amountDue: orderTotal,
        isPaid: false,
        isCod: true,
        isPrepaid: false,
        isRejected: false,
        codHandoverStatus,
        codHandoverNote,
        methodLabel,
        dueLabel: "Cash to Collect / Re-verify (Returned by SA)",
        shortDueLabel: "Returned by SA",
        paymentHeadline: "COD Handover Returned — Action Needed",
      };
    }

    return {
      orderTotal,
      amountPaid: 0,
      amountDue: orderTotal,
      isPaid: false,
      isCod: true,
      isPrepaid: false,
      isRejected,
      codHandoverStatus,
      codHandoverNote,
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
      codHandoverStatus: "NONE",
      codHandoverNote: null,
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
    codHandoverStatus: "NONE",
    codHandoverNote: null,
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

/**
 * Appends a handover event even if a similar label occurred earlier in history.
 */
export function appendHandoverEventNote(
  existing: string | null | undefined,
  marker: string,
  detail: string
): string {
  const entry = `${marker}: ${detail.trim()}`;
  const cleanExisting = (existing || "").trim();
  return cleanExisting ? `${cleanExisting} | ${entry}` : entry;
}
