-- DropIndex
DROP INDEX `carts_session_id_idx` ON `carts`;

-- DropIndex
DROP INDEX `categories_slug_idx` ON `categories`;

-- DropIndex
DROP INDEX `coupons_code_idx` ON `coupons`;

-- DropIndex
DROP INDEX `orders_order_number_idx` ON `orders`;

-- DropIndex
DROP INDEX `orders_status_idx` ON `orders`;

-- DropIndex
DROP INDEX `product_images_is_primary_idx` ON `product_images`;

-- DropIndex
DROP INDEX `product_variants_is_available_idx` ON `product_variants`;

-- DropIndex
DROP INDEX `product_variants_sku_idx` ON `product_variants`;

-- DropIndex
DROP INDEX `products_fragrance_family_idx` ON `products`;

-- DropIndex
DROP INDEX `products_gender_idx` ON `products`;

-- DropIndex
DROP INDEX `products_is_bestseller_idx` ON `products`;

-- DropIndex
DROP INDEX `products_is_featured_idx` ON `products`;

-- DropIndex
DROP INDEX `products_slug_idx` ON `products`;

-- DropIndex
DROP INDEX `products_status_idx` ON `products`;

-- DropIndex
DROP INDEX `reviews_is_approved_idx` ON `reviews`;

-- DropIndex
DROP INDEX `store_settings_key_idx` ON `store_settings`;

-- DropIndex
DROP INDEX `users_email_idx` ON `users`;

-- CreateIndex
CREATE INDEX `coupon_usages_coupon_id_user_id_idx` ON `coupon_usages`(`coupon_id`, `user_id`);

-- CreateIndex
CREATE INDEX `inventory_movements_variant_id_created_at_idx` ON `inventory_movements`(`variant_id`, `created_at`);

-- CreateIndex
CREATE INDEX `orders_user_id_created_at_idx` ON `orders`(`user_id`, `created_at`);

-- CreateIndex
CREATE INDEX `orders_status_created_at_idx` ON `orders`(`status`, `created_at`);

-- CreateIndex
CREATE INDEX `product_images_product_id_is_primary_display_order_idx` ON `product_images`(`product_id`, `is_primary`, `display_order`);

-- CreateIndex
CREATE INDEX `product_variants_product_id_is_available_price_idx` ON `product_variants`(`product_id`, `is_available`, `price`);

-- CreateIndex
CREATE INDEX `product_variants_is_available_stock_quantity_idx` ON `product_variants`(`is_available`, `stock_quantity`);

-- CreateIndex
CREATE INDEX `products_status_is_bestseller_created_at_idx` ON `products`(`status`, `is_bestseller`, `created_at`);

-- CreateIndex
CREATE INDEX `products_status_is_featured_created_at_idx` ON `products`(`status`, `is_featured`, `created_at`);

-- CreateIndex
CREATE INDEX `products_status_gender_created_at_idx` ON `products`(`status`, `gender`, `created_at`);

-- CreateIndex
CREATE INDEX `products_status_fragrance_family_idx` ON `products`(`status`, `fragrance_family`);

-- CreateIndex
CREATE INDEX `products_status_created_at_idx` ON `products`(`status`, `created_at`);

-- CreateIndex
CREATE INDEX `reviews_product_id_is_approved_created_at_idx` ON `reviews`(`product_id`, `is_approved`, `created_at`);
