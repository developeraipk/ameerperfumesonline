import { cache } from "react";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";
import { ProductStatus, FragranceGender, Prisma } from "@prisma/client";
import { ConflictError, NotFoundError } from "@/lib/exceptions";
import { ProductInput, CategoryInput } from "@/lib/validations/product";
import { matchAndRankProducts, sanitizeSearchQuery } from "@/lib/product-search";

export interface ProductFilterParams {
  categorySlug?: string;
  gender?: FragranceGender;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  size?: string;
  sortBy?: "featured" | "price-asc" | "price-desc" | "newest" | "bestseller";
  page?: number;
  limit?: number;
}

export type CatalogProductItem = Prisma.ProductGetPayload<{
  include: {
    images: { orderBy: { displayOrder: "asc" } };
    variants: { where: { isAvailable: true }; orderBy: { price: "asc" } };
    categories: { include: { category: true } };
  };
}>;

export class ProductService {
  /**
   * Fetches active featured products with primary image and lowest-priced variant.
   */
  static async getFeaturedProducts(limit = 4) {
    return prisma.product.findMany({
      where: {
        status: ProductStatus.ACTIVE,
        isFeatured: true,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        brand: true,
        shortDescription: true,
        isFeatured: true,
        isBestseller: true,
        images: {
          select: { url: true, altText: true },
          orderBy: { displayOrder: "asc" },
        },
        variants: {
          where: { isAvailable: true },
          orderBy: { price: "asc" },
          select: {
            id: true,
            sku: true,
            size: true,
            price: true,
            compareAtPrice: true,
            stockQuantity: true,
          },
        },
      },
      take: limit,
      orderBy: { createdAt: "desc" },
    });
  }

  /**
   * Fetches active bestselling products.
   */
  static async getBestsellers(limit = 4) {
    return prisma.product.findMany({
      where: {
        status: ProductStatus.ACTIVE,
        isBestseller: true,
      },
      select: {
        id: true,
        name: true,
        slug: true,
        brand: true,
        shortDescription: true,
        isFeatured: true,
        isBestseller: true,
        images: {
          select: { url: true, altText: true },
          orderBy: { displayOrder: "asc" },
        },
        variants: {
          where: { isAvailable: true },
          orderBy: { price: "asc" },
          select: {
            id: true,
            sku: true,
            size: true,
            price: true,
            compareAtPrice: true,
            stockQuantity: true,
          },
        },
      },
      take: limit,
      orderBy: { createdAt: "desc" },
    });
  }

  /**
   * Fetches active categories with product counts.
   * Uses Next.js unstable_cache when in web request context, with direct DB fallback for scripts/tests.
   */
  static async getCategories() {
    try {
      const getCached = unstable_cache(
        async () => {
          return prisma.category.findMany({
            where: { isActive: true },
            orderBy: { displayOrder: "asc" },
            include: {
              _count: {
                select: { products: true },
              },
            },
          });
        },
        ["active-categories-cache"],
        { revalidate: 3600, tags: ["categories"] }
      );
      return await getCached();
    } catch {
      return prisma.category.findMany({
        where: { isActive: true },
        orderBy: { displayOrder: "asc" },
        include: {
          _count: {
            select: { products: true },
          },
        },
      });
    }
  }

  /**
   * Fetches all categories for admin (including inactive).
   */
  static async getAllAdminCategories() {
    return prisma.category.findMany({
      orderBy: [{ displayOrder: "asc" }, { name: "asc" }],
      include: {
        _count: {
          select: { products: true },
        },
      },
    });
  }

  /**
   * Fetches single product by slug with all relations.
   * Wrapped in React cache() to deduplicate repeated SSR queries in generateMetadata + page component.
   */
  static getProductBySlug = cache(async (slug: string) => {
    return prisma.product.findUnique({
      where: { slug },
      include: {
        images: {
          orderBy: { displayOrder: "asc" },
        },
        variants: {
          orderBy: { price: "asc" },
        },
        categories: {
          include: { category: true },
        },
        reviews: {
          where: { isApproved: true },
          include: { user: { select: { name: true } } },
          orderBy: { createdAt: "desc" },
        },
      },
    });
  });

  /**
   * Fetches single product by ID for admin edit.
   */
  static async getProductById(id: string) {
    return prisma.product.findUnique({
      where: { id },
      include: {
        images: { orderBy: { displayOrder: "asc" } },
        variants: { orderBy: { price: "asc" } },
        categories: { include: { category: true } },
      },
    });
  }

  /**
   * Fetches related products.
   */
  static async getRelatedProducts(productId: string, limit = 4) {
    return prisma.product.findMany({
      where: {
        id: { not: productId },
        status: ProductStatus.ACTIVE,
      },
      include: {
        images: { orderBy: { displayOrder: "asc" } },
        variants: { where: { isAvailable: true }, orderBy: { price: "asc" } },
      },
      take: limit,
    });
  }

  /**
   * Filtered & paginated catalog retrieval with database queries.
   */
  static async getProducts(params: ProductFilterParams = {}) {
    const {
      categorySlug,
      gender,
      minPrice,
      maxPrice,
      search,
      size,
      sortBy = "featured",
      page = 1,
      limit = 12,
    } = params;

    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {
      status: ProductStatus.ACTIVE,
    };

    if (categorySlug) {
      where.categories = {
        some: {
          category: {
            slug: categorySlug,
          },
        },
      };
    }

    if (gender) {
      where.gender = gender;
    }

    const cleanedSearch = sanitizeSearchQuery(search);
    if (cleanedSearch) {
      // Match in memory without SQL LIKE/contains to avoid MariaDB collation errors
      const candidates = await prisma.product.findMany({
        where,
        select: {
          id: true,
          name: true,
          slug: true,
          brand: true,
          shortDescription: true,
          description: true,
          fragranceFamily: true,
          topNotes: true,
          middleNotes: true,
          baseNotes: true,
          isBestseller: true,
          isFeatured: true,
          createdAt: true,
          categories: {
            select: {
              category: {
                select: { name: true },
              },
            },
          },
        },
      });

      const matchedIds = matchAndRankProducts(candidates, cleanedSearch).map((p) => p.id);
      if (matchedIds.length === 0) {
        return {
          products: [],
          total: 0,
          page,
          limit,
          totalPages: 0,
        };
      }

      where.id = { in: matchedIds };
    }

    const variantWhere: Prisma.ProductVariantWhereInput = { isAvailable: true };
    if (minPrice !== undefined || maxPrice !== undefined) {
      const priceFilter: Prisma.DecimalFilter = {};
      if (minPrice !== undefined) priceFilter.gte = minPrice;
      if (maxPrice !== undefined) priceFilter.lte = maxPrice;
      variantWhere.price = priceFilter;
    }
    if (size) {
      variantWhere.size = size;
    }

    if (Object.keys(variantWhere).length > 1) {
      where.variants = {
        some: variantWhere,
      };
    }

    let orderBy: Prisma.ProductOrderByWithRelationInput | Prisma.ProductOrderByWithRelationInput[] = { createdAt: "desc" };
    if (sortBy === "bestseller") {
      orderBy = [{ isBestseller: "desc" }, { createdAt: "desc" }];
    } else if (sortBy === "featured") {
      orderBy = [{ isFeatured: "desc" }, { createdAt: "desc" }];
    } else if (sortBy === "newest") {
      orderBy = { createdAt: "desc" };
    }

    let items: CatalogProductItem[] = [];
    let total = 0;

    if (sortBy === "price-asc" || sortBy === "price-desc") {
      const dir = sortBy === "price-asc" ? "asc" : "desc";
      const matchingVariants = await prisma.productVariant.findMany({
        where: {
          isAvailable: true,
          product: where,
        },
        orderBy: { price: dir },
        select: { productId: true },
        distinct: ["productId"],
      });

      total = matchingVariants.length;
      const pagedProductIds = matchingVariants.slice(skip, skip + limit).map((v) => v.productId);

      if (pagedProductIds.length > 0) {
        const fetchedProducts = await prisma.product.findMany({
          where: { id: { in: pagedProductIds } },
          include: {
            images: { orderBy: { displayOrder: "asc" } },
            variants: { where: { isAvailable: true }, orderBy: { price: "asc" } },
            categories: { include: { category: true } },
          },
        });

        // Preserve authoritative database price ordering
        items = pagedProductIds
          .map((id) => fetchedProducts.find((p) => p.id === id))
          .filter((p): p is CatalogProductItem => p !== undefined);
      }
    } else {
      [items, total] = await Promise.all([
        prisma.product.findMany({
          where,
          include: {
            images: { orderBy: { displayOrder: "asc" } },
            variants: { where: { isAvailable: true }, orderBy: { price: "asc" } },
            categories: { include: { category: true } },
          },
          orderBy,
          skip,
          take: limit,
        }),
        prisma.product.count({ where }),
      ]);
    }

    return {
      products: items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // ---------------------------------------------------------------------------
  // ADMINISTRATIVE OPERATIONS
  // ---------------------------------------------------------------------------

  /**
   * Fetches paginated products for the admin panel (including DRAFT & ARCHIVED).
   */
  static async getAdminProducts(params: {
    status?: ProductStatus;
    search?: string;
    page?: number;
    limit?: number;
  } = {}) {
    const { status, search, page = 1, limit = 20 } = params;
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {};
    if (status) {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { slug: { contains: search } },
        { brand: { contains: search } },
      ];
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          images: { orderBy: { displayOrder: "asc" } },
          variants: { orderBy: { price: "asc" } },
          categories: { include: { category: true } },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.product.count({ where }),
    ]);

    return {
      products,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Creates a new product with variants, categories, images, and inventory in a transaction.
   */
  static async createProduct(input: ProductInput, performedById?: string) {
    // 1. Verify slug uniqueness
    const existing = await prisma.product.findUnique({
      where: { slug: input.slug },
    });
    if (existing) {
      throw new ConflictError(`A product with the slug "${input.slug}" already exists.`);
    }

    // 2. Verify SKU uniqueness
    for (const v of input.variants) {
      const existingSku = await prisma.productVariant.findUnique({
        where: { sku: v.sku },
      });
      if (existingSku) {
        throw new ConflictError(`A variant with the SKU "${v.sku}" already exists.`);
      }
    }

    // 3. Transactional Creation
    return prisma.$transaction(async (tx) => {
      const product = await tx.product.create({
        data: {
          name: input.name,
          slug: input.slug,
          shortDescription: input.shortDescription || null,
          description: input.description,
          brand: input.brand || "Ameer Perfumes",
          fragranceFamily: null,
          topNotes: null,
          middleNotes: null,
          baseNotes: null,
          extraNotes: null,
          gender: input.gender,
          status: input.status,
          isFeatured: input.isFeatured,
          isBestseller: input.isBestseller,
          seoTitle: input.seoTitle || null,
          seoDescription: input.seoDescription || null,
        },
      });

      // Link categories
      if (input.categoryIds && input.categoryIds.length > 0) {
        await tx.productCategory.createMany({
          data: input.categoryIds.map((cid) => ({
            productId: product.id,
            categoryId: cid,
          })),
        });
      }

      // Create variants & initial stock movements
      for (const v of input.variants) {
        const stockQty = v.stockQuantity ?? 999;
        await tx.productVariant.create({
          data: {
            productId: product.id,
            sku: v.sku,
            size: v.size,
            price: new Prisma.Decimal(v.price),
            compareAtPrice: v.compareAtPrice ? new Prisma.Decimal(v.compareAtPrice) : null,
            stockQuantity: stockQty,
            isAvailable: v.isAvailable,
          },
        });
      }

      // Create images
      if (input.images && input.images.length > 0) {
        const hasExplicitPrimary = input.images.some((img) => img.isPrimary);
        await tx.productImage.createMany({
          data: input.images.map((img, idx) => ({
            productId: product.id,
            publicId: img.publicId,
            url: img.url,
            altText: img.altText || product.name,
            isPrimary: hasExplicitPrimary ? Boolean(img.isPrimary) : idx === 0,
            displayOrder: img.displayOrder !== undefined ? img.displayOrder : idx,
          })),
        });
      }

      // Record audit log
      await tx.auditLog.create({
        data: {
          userId: performedById || null,
          action: "PRODUCT_CREATE",
          entityType: "Product",
          entityId: product.id,
          newState: {
            name: product.name,
            slug: product.slug,
            status: product.status,
            variantsCount: input.variants.length,
          },
        },
      });

      return product;
    });
  }

  /**
   * Updates an existing product, variants, and categories transactionally.
   */
  static async updateProduct(id: string, input: ProductInput, performedById?: string) {
    const existing = await prisma.product.findUnique({
      where: { id },
      include: { variants: true, images: true, categories: true },
    });

    if (!existing) {
      throw new NotFoundError("Product not found.");
    }

    // Check slug collision
    if (input.slug !== existing.slug) {
      const slugConflict = await prisma.product.findUnique({
        where: { slug: input.slug },
      });
      if (slugConflict && slugConflict.id !== id) {
        throw new ConflictError(`A product with the slug "${input.slug}" already exists.`);
      }
    }

    return prisma.$transaction(async (tx) => {
      // 1. Update core product details
      const updated = await tx.product.update({
        where: { id },
        data: {
          name: input.name,
          slug: input.slug,
          shortDescription: input.shortDescription || null,
          description: input.description,
          brand: input.brand || "Ameer Perfumes",
          fragranceFamily: null,
          topNotes: null,
          middleNotes: null,
          baseNotes: null,
          extraNotes: null,
          gender: input.gender,
          status: input.status,
          isFeatured: input.isFeatured,
          isBestseller: input.isBestseller,
          seoTitle: input.seoTitle || null,
          seoDescription: input.seoDescription || null,
        },
      });

      // 2. Sync categories
      await tx.productCategory.deleteMany({ where: { productId: id } });
      if (input.categoryIds && input.categoryIds.length > 0) {
        await tx.productCategory.createMany({
          data: input.categoryIds.map((cid) => ({
            productId: id,
            categoryId: cid,
          })),
        });
      }

      // 3. Upsert variants
      for (const v of input.variants) {
        const stockQty = v.stockQuantity ?? 999;
        if (v.id) {
          await tx.productVariant.update({
            where: { id: v.id },
            data: {
              sku: v.sku,
              size: v.size,
              price: new Prisma.Decimal(v.price),
              compareAtPrice: v.compareAtPrice ? new Prisma.Decimal(v.compareAtPrice) : null,
              stockQuantity: stockQty,
              isAvailable: v.isAvailable,
            },
          });
        } else {
          // New variant
          await tx.productVariant.create({
            data: {
              productId: id,
              sku: v.sku,
              size: v.size,
              price: new Prisma.Decimal(v.price),
              compareAtPrice: v.compareAtPrice ? new Prisma.Decimal(v.compareAtPrice) : null,
              stockQuantity: stockQty,
              isAvailable: v.isAvailable,
            },
          });
        }
      }

      // 4. Sync images
      await tx.productImage.deleteMany({ where: { productId: id } });
      if (input.images && input.images.length > 0) {
        const hasExplicitPrimary = input.images.some((img) => img.isPrimary);
        await tx.productImage.createMany({
          data: input.images.map((img, idx) => ({
            productId: id,
            publicId: img.publicId,
            url: img.url,
            altText: img.altText || input.name,
            isPrimary: hasExplicitPrimary ? Boolean(img.isPrimary) : idx === 0,
            displayOrder: img.displayOrder !== undefined ? img.displayOrder : idx,
          })),
        });
      }

      // 5. Audit log
      await tx.auditLog.create({
        data: {
          userId: performedById || null,
          action: "PRODUCT_UPDATE",
          entityType: "Product",
          entityId: id,
          previousState: { name: existing.name, status: existing.status },
          newState: { name: updated.name, status: updated.status },
        },
      });

      return updated;
    });
  }

  /**
   * Soft deletes / archives a product. Never hard deletes products with orders.
   */
  static async archiveProduct(id: string, performedById?: string) {
    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundError("Product not found.");

    const updated = await prisma.product.update({
      where: { id },
      data: { status: ProductStatus.ARCHIVED },
    });

    await prisma.auditLog.create({
      data: {
        userId: performedById || null,
        action: "PRODUCT_ARCHIVE",
        entityType: "Product",
        entityId: id,
        previousState: { status: product.status },
        newState: { status: ProductStatus.ARCHIVED },
      },
    });

    return updated;
  }

  /**
   * Restores an archived product.
   */
  static async restoreProduct(id: string, performedById?: string) {
    const product = await prisma.product.findUnique({ where: { id } });
    if (!product) throw new NotFoundError("Product not found.");

    const updated = await prisma.product.update({
      where: { id },
      data: { status: ProductStatus.ACTIVE },
    });

    await prisma.auditLog.create({
      data: {
        userId: performedById || null,
        action: "PRODUCT_RESTORE",
        entityType: "Product",
        entityId: id,
        previousState: { status: product.status },
        newState: { status: ProductStatus.ACTIVE },
      },
    });

    return updated;
  }

  /**
   * Permanently deletes a perfume formulation and all associated variants,
   * images, and catalog references from the database.
   * Safely disassociates past order items to preserve historical customer records.
   */
  static async deleteProductPermanently(id: string, performedById?: string) {
    const product = await prisma.product.findUnique({
      where: { id },
      include: { variants: { select: { id: true } } },
    });
    if (!product) throw new NotFoundError("Product not found.");

    return prisma.$transaction(async (tx) => {
      const variantIds = product.variants.map((v) => v.id);

      // Disconnect order items by setting variantId to null (preserves order snapshot)
      if (variantIds.length > 0) {
        await tx.orderItem.updateMany({
          where: { variantId: { in: variantIds } },
          data: { variantId: null },
        });

        // Delete cart and wishlist items
        await tx.cartItem.deleteMany({
          where: { variantId: { in: variantIds } },
        });
        await tx.wishlistItem.deleteMany({
          where: { variantId: { in: variantIds } },
        });

        // Delete inventory movements for these variants
        await tx.inventoryMovement.deleteMany({
          where: { variantId: { in: variantIds } },
        });

        // Delete variants
        await tx.productVariant.deleteMany({
          where: { productId: id },
        });
      }

      // Delete category joins, images, reviews, wishlists
      await tx.productCategory.deleteMany({ where: { productId: id } });
      await tx.productImage.deleteMany({ where: { productId: id } });
      await tx.review.deleteMany({ where: { productId: id } });
      await tx.wishlistItem.deleteMany({ where: { productId: id } });

      // Delete the product itself
      const deleted = await tx.product.delete({
        where: { id },
      });

      // Audit log
      await tx.auditLog.create({
        data: {
          userId: performedById || null,
          action: "PRODUCT_DELETE_PERMANENT",
          entityType: "Product",
          entityId: id,
          previousState: { name: product.name, slug: product.slug, status: product.status },
          newState: { deleted: true },
        },
      });

      return deleted;
    });
  }

  /**
   * Category creation for admin.
   */
  static async createCategory(input: CategoryInput) {
    const existing = await prisma.category.findUnique({ where: { slug: input.slug } });
    if (existing) {
      throw new ConflictError(`Category with slug "${input.slug}" already exists.`);
    }

    return prisma.category.create({
      data: {
        name: input.name,
        slug: input.slug,
        description: input.description || null,
        imageUrl: input.imageUrl || null,
        parentId: input.parentId || null,
        displayOrder: input.displayOrder,
        isActive: input.isActive,
      },
    });
  }
}
