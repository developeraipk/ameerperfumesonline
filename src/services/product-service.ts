import { prisma } from "@/lib/prisma";
import { ProductStatus, FragranceGender, Prisma } from "@prisma/client";
import { ConflictError, NotFoundError } from "@/lib/exceptions";
import { ProductInput, CategoryInput } from "@/lib/validations/product";

export interface ProductFilterParams {
  categorySlug?: string;
  gender?: FragranceGender;
  fragranceFamily?: string;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  size?: string;
  sortBy?: "featured" | "price-asc" | "price-desc" | "newest" | "bestseller";
  page?: number;
  limit?: number;
}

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
      include: {
        images: {
          orderBy: { displayOrder: "asc" },
        },
        variants: {
          where: { isAvailable: true },
          orderBy: { price: "asc" },
        },
        categories: {
          include: { category: true },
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
      include: {
        images: {
          orderBy: { displayOrder: "asc" },
        },
        variants: {
          where: { isAvailable: true },
          orderBy: { price: "asc" },
        },
        categories: {
          include: { category: true },
        },
      },
      take: limit,
      orderBy: { createdAt: "desc" },
    });
  }

  /**
   * Fetches active categories with product counts.
   */
  static async getCategories() {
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
   */
  static async getProductBySlug(slug: string) {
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
  }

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
  static async getRelatedProducts(productId: string, fragranceFamily?: string | null, limit = 4) {
    return prisma.product.findMany({
      where: {
        id: { not: productId },
        status: ProductStatus.ACTIVE,
        ...(fragranceFamily ? { fragranceFamily } : {}),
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
      fragranceFamily,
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

    if (fragranceFamily) {
      where.fragranceFamily = fragranceFamily;
    }

    if (search) {
      where.OR = [
        { name: { contains: search } },
        { description: { contains: search } },
        { shortDescription: { contains: search } },
        { fragranceFamily: { contains: search } },
      ];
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

    const [items, total] = await Promise.all([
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

    if (sortBy === "price-asc") {
      items.sort((a, b) => Number(a.variants[0]?.price || 0) - Number(b.variants[0]?.price || 0));
    } else if (sortBy === "price-desc") {
      items.sort((a, b) => Number(b.variants[0]?.price || 0) - Number(a.variants[0]?.price || 0));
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
          fragranceFamily: input.fragranceFamily || null,
          topNotes: input.topNotes || null,
          middleNotes: input.middleNotes || null,
          baseNotes: input.baseNotes || null,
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
        const variant = await tx.productVariant.create({
          data: {
            productId: product.id,
            sku: v.sku,
            size: v.size,
            price: new Prisma.Decimal(v.price),
            compareAtPrice: v.compareAtPrice ? new Prisma.Decimal(v.compareAtPrice) : null,
            stockQuantity: v.stockQuantity,
            isAvailable: v.isAvailable,
          },
        });

        if (v.stockQuantity > 0) {
          await tx.inventoryMovement.create({
            data: {
              variantId: variant.id,
              type: "OPENING",
              quantityChange: v.stockQuantity,
              quantityAfter: v.stockQuantity,
              reason: "Initial product creation load",
              performedById: performedById || null,
            },
          });
        }
      }

      // Create images
      if (input.images && input.images.length > 0) {
        await tx.productImage.createMany({
          data: input.images.map((img, idx) => ({
            productId: product.id,
            publicId: img.publicId,
            url: img.url,
            altText: img.altText || product.name,
            isPrimary: img.isPrimary || idx === 0,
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
          fragranceFamily: input.fragranceFamily || null,
          topNotes: input.topNotes || null,
          middleNotes: input.middleNotes || null,
          baseNotes: input.baseNotes || null,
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
        if (v.id) {
          const oldVariant = existing.variants.find((ov) => ov.id === v.id);
          const stockDiff = v.stockQuantity - (oldVariant?.stockQuantity || 0);

          await tx.productVariant.update({
            where: { id: v.id },
            data: {
              sku: v.sku,
              size: v.size,
              price: new Prisma.Decimal(v.price),
              compareAtPrice: v.compareAtPrice ? new Prisma.Decimal(v.compareAtPrice) : null,
              stockQuantity: v.stockQuantity,
              isAvailable: v.isAvailable,
            },
          });

          if (stockDiff !== 0) {
            await tx.inventoryMovement.create({
              data: {
                variantId: v.id,
                type: "ADJUSTMENT_MANUAL",
                quantityChange: stockDiff,
                quantityAfter: v.stockQuantity,
                reason: "Administrative stock level adjustment during product edit",
                performedById: performedById || null,
              },
            });
          }
        } else {
          // New variant
          const createdVar = await tx.productVariant.create({
            data: {
              productId: id,
              sku: v.sku,
              size: v.size,
              price: new Prisma.Decimal(v.price),
              compareAtPrice: v.compareAtPrice ? new Prisma.Decimal(v.compareAtPrice) : null,
              stockQuantity: v.stockQuantity,
              isAvailable: v.isAvailable,
            },
          });

          if (v.stockQuantity > 0) {
            await tx.inventoryMovement.create({
              data: {
                variantId: createdVar.id,
                type: "OPENING",
                quantityChange: v.stockQuantity,
                quantityAfter: v.stockQuantity,
                reason: "New variant added to existing product",
                performedById: performedById || null,
              },
            });
          }
        }
      }

      // 4. Sync images
      await tx.productImage.deleteMany({ where: { productId: id } });
      if (input.images && input.images.length > 0) {
        await tx.productImage.createMany({
          data: input.images.map((img, idx) => ({
            productId: id,
            publicId: img.publicId,
            url: img.url,
            altText: img.altText || input.name,
            isPrimary: img.isPrimary || idx === 0,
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
