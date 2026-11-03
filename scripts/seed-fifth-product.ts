import "dotenv/config";
import { prisma } from "../src/lib/prisma";

async function main() {
  console.log("Adding 5th product: Sultan Attar...");

  // 1. Ensure Velvet Amber is also marked as bestseller
  await prisma.product.updateMany({
    where: { slug: "velvet-amber" },
    data: { isBestseller: true },
  });

  // 2. Find or create the category "attar-pure-oils"
  let category = await prisma.category.findUnique({
    where: { slug: "attar-pure-oils" },
  });

  if (!category) {
    category = await prisma.category.create({
      data: {
        name: "Attar & Concentrated Oils",
        slug: "attar-pure-oils",
        description: "Non-alcoholic, pure artisanal perfume oils formulated for intimate longevity.",
        displayOrder: 5,
        isActive: true,
      },
    });
  }

  // 3. Upsert Sultan Attar
  const product = await prisma.product.upsert({
    where: { slug: "sultan-attar" },
    update: {
      name: "Sultan Attar",
      shortDescription:
        "Pure concentrated artisanal perfume oil steeped in royal Taif rose and aged white ambergris.",
      description:
        "Sultan Attar is hand-poured into heavy faceted crystal flacons. Formulated at 40% Extrait concentration with zero alcohol for intimate projection and legendary longevity. Notes of royal Taif rose petals, Mysore sandalwood, and warm golden ambergris.",
      fragranceFamily: "Attar & Pure Oils",
      topNotes: "Taif Rose, Persian Saffron, Bergamot Blossom",
      middleNotes: "Aged White Ambergris, Smoked Cardamom, Jasmine Sambac",
      baseNotes: "Mysore Sandalwood, Royal Musk, Dark Oud Resin",
      gender: "UNISEX",
      status: "ACTIVE",
      isFeatured: true,
      isBestseller: true,
    },
    create: {
      name: "Sultan Attar",
      slug: "sultan-attar",
      shortDescription:
        "Pure concentrated artisanal perfume oil steeped in royal Taif rose and aged white ambergris.",
      description:
        "Sultan Attar is hand-poured into heavy faceted crystal flacons. Formulated at 40% Extrait concentration with zero alcohol for intimate projection and legendary longevity. Notes of royal Taif rose petals, Mysore sandalwood, and warm golden ambergris.",
      fragranceFamily: "Attar & Pure Oils",
      topNotes: "Taif Rose, Persian Saffron, Bergamot Blossom",
      middleNotes: "Aged White Ambergris, Smoked Cardamom, Jasmine Sambac",
      baseNotes: "Mysore Sandalwood, Royal Musk, Dark Oud Resin",
      gender: "UNISEX",
      status: "ACTIVE",
      isFeatured: true,
      isBestseller: true,
    },
  });

  // 4. Link category
  await prisma.productCategory.upsert({
    where: {
      productId_categoryId: {
        productId: product.id,
        categoryId: category.id,
      },
    },
    update: {},
    create: {
      productId: product.id,
      categoryId: category.id,
    },
  });

  // 5. Product Image
  const imageUrl = "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=800&q=80";
  const existingImage = await prisma.productImage.findFirst({
    where: { productId: product.id },
  });

  if (!existingImage) {
    await prisma.productImage.create({
      data: {
        productId: product.id,
        publicId: "ameer-perfumes/products/sultan-attar-main",
        url: imageUrl,
        altText: "Sultan Attar Luxury Perfume Flacon",
        isPrimary: true,
        displayOrder: 0,
      },
    });
  } else {
    await prisma.productImage.update({
      where: { id: existingImage.id },
      data: {
        url: imageUrl,
        altText: "Sultan Attar Luxury Perfume Flacon",
      },
    });
  }

  // 6. Variants
  const variants = [
    { sku: "SA-12", size: "12ml", price: 4200.0, compareAtPrice: 4900.0, stock: 40 },
    { sku: "SA-30", size: "30ml", price: 7200.0, compareAtPrice: 8200.0, stock: 25 },
    { sku: "SA-50", size: "50ml", price: 11500.0, compareAtPrice: 13000.0, stock: 15 },
  ];

  for (const v of variants) {
    await prisma.productVariant.upsert({
      where: { sku: v.sku },
      update: {
        size: v.size,
        price: v.price,
        compareAtPrice: v.compareAtPrice,
        stockQuantity: v.stock,
        isAvailable: true,
      },
      create: {
        productId: product.id,
        sku: v.sku,
        size: v.size,
        price: v.price,
        compareAtPrice: v.compareAtPrice,
        stockQuantity: v.stock,
        isAvailable: true,
      },
    });
  }

  const allActive = await prisma.product.findMany({
    where: { status: "ACTIVE" },
    select: { id: true, name: true, slug: true, isBestseller: true },
  });

  console.log("Successfully updated! Total active products now:", allActive.length);
  console.log(allActive);

  process.exit(0);
}

main().catch((err) => {
  console.error("Error inserting Sultan Attar:", err);
  process.exit(1);
});
