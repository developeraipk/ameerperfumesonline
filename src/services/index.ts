/**
 * Ameer Perfumes — Business Logic Services Layer
 *
 * All database operations and domain logic must be encapsulated in services.
 * Route handlers and Server Actions call services; they do not perform raw DB mutations directly.
 */

export * from "./user-service";
export * from "./product-service";
export * from "./order-service";
export * from "./admin-service";
