/**
 * Ameer Perfumes — Business Logic Services Layer
 *
 * All database operations and domain logic must be encapsulated in services.
 * Route handlers and Server Actions call services; they do not perform raw DB mutations directly.
 */

export const SERVICE_REGISTRY = {
  products: "ProductService",
  orders: "OrderService",
  cart: "CartService",
  users: "UserService",
  coupons: "CouponService",
  inventory: "InventoryService",
} as const;
