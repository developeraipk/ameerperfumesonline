/**
 * Core Domain Enums & Types for Ameer Perfumes
 */

export type UserRole = "CUSTOMER" | "STAFF" | "ORDER_ADMIN" | "MANAGER" | "ADMIN" | "SUPER_ADMIN";

export type ProductStatus = "DRAFT" | "ACTIVE" | "ARCHIVED";

export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED"
  | "RETURNED"
  | "REFUNDED";

export type PaymentStatus = "UNPAID" | "PENDING" | "PAID" | "FAILED" | "REFUNDED";

export type PaymentMethod = "COD" | "BANK_TRANSFER" | "EASYPAISA" | "JAZZCASH";

export type InventoryMovementType =
  | "OPENING"
  | "PURCHASE"
  | "SALE"
  | "RETURN"
  | "CANCELLATION"
  | "ADJUSTMENT_MANUAL"
  | "DAMAGE";

export interface PaginationParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
}
