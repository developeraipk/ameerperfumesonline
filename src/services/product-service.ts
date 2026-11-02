import { prisma } from "@/lib/prisma";
import { ProductStatus, FragranceGender, Prisma } from "@prisma/client";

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
   * Fetches active categories with active product count.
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
   * Fetches single product by slug with all variants, images, categories and approved reviews.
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
   * Fetches related products sharing categories or fragrance families.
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

    // Build where clause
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

    // Variant-level filters (price, size)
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

    // Determine sorting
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

    // Client/In-memory sort adjustment for variant price if requested
    if (sortBy === "price-asc") {
      items.sort((a, b) => {
        const pA = Number(a.variants[0]?.price || 0);
        const pB = Number(b.variants[0]?.price || 0);
        return pA - pB;
      });
    } else if (sortBy === "price-desc") {
      items.sort((a, b) => {
        const pA = Number(a.variants[0]?.price || 0);
        const pB = Number(b.variants[0]?.price || 0);
        return pB - pA;
      });
    }

    return {
      products: items,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}
