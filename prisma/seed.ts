import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaMariaDb } from "@prisma/adapter-mariadb";

const databaseUrl = process.env.DATABASE_URL || "mysql://root:@localhost:3306/ameer_perfumes";
const adapter = new PrismaMariaDb(databaseUrl);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Seeding database for Ameer Perfumes...");

  // 1. Store Settings
  console.log("-> Seeding store settings...");
  const settings = [
    { key: "store_name", value: "Ameer Perfumes", description: "Official store brand name", isPublic: true },
    { key: "store_tagline", value: "Artisanal Luxury Fragrances Pakistan", description: "Brand motto", isPublic: true },
    { key: "primary_currency", value: "PKR", description: "Default currency code", isPublic: true },
    { key: "currency_symbol", value: "Rs.", description: "Default currency symbol", isPublic: true },
    { key: "contact_email", value: "official@ameerperfumespk.com", description: "Customer care email", isPublic: true },
    { key: "contact_phone", value: "+92 310 0988522", description: "Customer care phone / WhatsApp", isPublic: true },
    { key: "contact_address", value: "Kohat Road, Near Sports Complex, Bannu, KPK, Pakistan", description: "Store location", isPublic: true },
    { key: "support_hours", value: "Mon - Sun: 8:00 AM - 5:00 PM PKT (Open 7 Days)", description: "Store & concierge operating hours", isPublic: true },
    { key: "free_shipping_threshold", value: "5000", description: "Minimum order for free nationwide delivery (PKR)", isPublic: true },
  ];

  for (const s of settings) {
    await prisma.storeSetting.upsert({
      where: { key: s.key },
      update: s,
      create: s,
    });
  }

  // 2. Shipping Zones
  console.log("-> Seeding Pakistani shipping zones...");
  const shippingZones = [
    {
      name: "Karachi Same/Next-Day Express",
      regions: "Karachi, Clifton, DHA, Gulshan, PECHS, Nazimabad, Malir, Korangi",
      rate: 150.00,
      freeShippingThreshold: 5000.00,
      estimatedDays: "1-2 Business Days",
      isActive: true,
    },
    {
      name: "Punjab & Major Metropolitan Centers",
      regions: "Lahore, Islamabad, Rawalpindi, Faisalabad, Multan, Sialkot, Gujranwala",
      rate: 250.00,
      freeShippingThreshold: 5000.00,
      estimatedDays: "2-3 Business Days",
      isActive: true,
    },
    {
      name: "Nationwide Rest of Pakistan",
      regions: "Peshawar, Quetta, Abbottabad, Hyderabad, Sukkur, Bahawalpur, Gilgit, Muzaffarabad, Gwadar, Rest of Pakistan",
      rate: 350.00,
      freeShippingThreshold: 6000.00,
      estimatedDays: "3-5 Business Days",
      isActive: true,
    },
  ];

  for (const sz of shippingZones) {
    const existing = await prisma.shippingZone.findFirst({ where: { name: sz.name } });
    if (!existing) {
      await prisma.shippingZone.create({ data: sz });
    }
  }

  // 3. Categories
  console.log("-> Seeding perfume categories...");
  const categoriesData = [
    {
      name: "Oriental & Oud",
      slug: "oriental-oud",
      description: "Opulent creations steeped in rare Cambodian, Hindi, and Taif oud essences.",
      displayOrder: 1,
    },
    {
      name: "Woody & Amber",
      slug: "woody-amber",
      description: "Warm, resonant profiles echoing golden amber, virgin cedarwood, and vetiver.",
      displayOrder: 2,
    },
    {
      name: "Floral & Rose",
      slug: "floral-rose",
      description: "Sublime botanical symphonies starring Damask rose, jasmine sambac, and iris.",
      displayOrder: 3,
    },
    {
      name: "Fresh & Citrus",
      slug: "fresh-citrus",
      description: "Vibrant and invigorating openings with bergamot, neroli, and sparkling spices.",
      displayOrder: 4,
    },
    {
      name: "Attar & Concentrated Oils",
      slug: "attar-pure-oils",
      description: "Non-alcoholic, pure artisanal perfume oils formulated for intimate longevity.",
      displayOrder: 5,
    },
  ];

  const categoryMap = new Map<string, string>();
  for (const cat of categoriesData) {
    const record = await prisma.category.upsert({
      where: { slug: cat.slug },
      update: cat,
      create: cat,
    });
    categoryMap.set(cat.slug, record.id);
  }

  // 4. Products & Variants
  console.log("-> Seeding luxury fragrance products & variants...");
  const products = [
    {
      name: "Oud Royale",
      slug: "oud-royale",
      shortDescription: "A regal Extrait de Parfum anchored by aged Cambodian agarwood and Taif rose.",
      description:
        "Oud Royale is the crowning jewel of Ameer Perfumes. Opening with a luminous hint of saffron and cardamom, it unfolds into a majestic heart of rare Taif rose before deepening into vintage Cambodian agarwood, Mysore sandalwood, and warm ambergris. Formulated at 35% oil concentration for extraordinary projection in South Asian climates.",
      fragranceFamily: "Oriental Oud",
      topNotes: "Persian Saffron, Cardamom, Bergamot",
      middleNotes: "Taif Rose, Jasmine Sambac, Nutmeg",
      baseNotes: "Cambodian Agarwood (Oud), Mysore Sandalwood, Ambergris, Dark Musk",
      gender: "UNISEX" as const,
      status: "ACTIVE" as const,
      isFeatured: true,
      isBestseller: true,
      categorySlug: "oriental-oud",
      variants: [
        { sku: "OR-30", size: "30ml", price: 6500.00, compareAtPrice: 7500.00, stock: 50 },
        { sku: "OR-50", size: "50ml", price: 9800.00, compareAtPrice: 11500.00, stock: 35 },
        { sku: "OR-100", size: "100ml", price: 16500.00, compareAtPrice: 19500.00, stock: 20 },
      ],
      image: {
        publicId: "ameer-perfumes/products/oud-royale-main",
        url: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=800&q=80",
        altText: "Oud Royale Luxury Perfume Bottle",
      },
    },
    {
      name: "Velvet Amber",
      slug: "velvet-amber",
      shortDescription: "Sensual warm amber enfolded in smoky Madagascar vanilla and tonka bean.",
      description:
        "Velvet Amber envelops the wearer in rich warmth and intimate sophistication. Featuring a velvety amber chord enriched by balsamic vanilla pods, guaiac wood, and roasted tonka bean, it provides an alluring trail of understated luxury.",
      fragranceFamily: "Woody Amber",
      topNotes: "Sweet Orange, Cinnamon Bark, Pink Pepper",
      middleNotes: "Golden Amber, Guaiac Wood, Heliotrope",
      baseNotes: "Madagascar Vanilla, Roasted Tonka Bean, Atlas Cedarwood",
      gender: "UNISEX" as const,
      status: "ACTIVE" as const,
      isFeatured: true,
      isBestseller: true,
      categorySlug: "woody-amber",
      variants: [
        { sku: "VA-30", size: "30ml", price: 5200.00, compareAtPrice: 6000.00, stock: 60 },
        { sku: "VA-50", size: "50ml", price: 7900.00, compareAtPrice: 9000.00, stock: 40 },
        { sku: "VA-100", size: "100ml", price: 13500.00, compareAtPrice: 15500.00, stock: 25 },
      ],
      image: {
        publicId: "ameer-perfumes/products/velvet-amber-main",
        url: "https://images.unsplash.com/photo-1547887537-6158d64c35b3?auto=format&fit=crop&w=800&q=80",
        altText: "Velvet Amber Luxury Perfume Bottle",
      },
    },
    {
      name: "Imperial Rose",
      slug: "imperial-rose",
      shortDescription: "An ethereal floral tapestry of Turkish Damask rose and powdery white musk.",
      description:
        "Imperial Rose is an ode to classic Mughal gardens. Tender morning dew graces blooming Ispahan and Damask roses, gracefully blending with lychee fruit and anchored by sheer white musk and blonde woods.",
      fragranceFamily: "Floral Rose",
      topNotes: "Lychee, Italian Mandarin, Dewy Green Notes",
      middleNotes: "Turkish Damask Rose, Peony, Bulgarian Rose Absolute",
      baseNotes: "White Musk, Cashmere Wood, Soft Cedar",
      gender: "WOMEN" as const,
      status: "ACTIVE" as const,
      isFeatured: false,
      isBestseller: true,
      categorySlug: "floral-rose",
      variants: [
        { sku: "IR-30", size: "30ml", price: 4800.00, compareAtPrice: 5500.00, stock: 45 },
        { sku: "IR-50", size: "50ml", price: 7200.00, compareAtPrice: 8200.00, stock: 30 },
        { sku: "IR-100", size: "100ml", price: 12000.00, compareAtPrice: 14000.00, stock: 15 },
      ],
      image: {
        publicId: "ameer-perfumes/products/imperial-rose-main",
        url: "https://images.unsplash.com/photo-1588405748880-12d1d2a59f75?auto=format&fit=crop&w=800&q=80",
        altText: "Imperial Rose Luxury Perfume Bottle",
      },
    },
    {
      name: "Lahore Nights",
      slug: "lahore-nights",
      shortDescription: "A charismatic, spicy nocturnal blend of saffron, Tuscan leather, and dark patchouli.",
      description:
        "Inspired by the cultural vitality and historic grandeur of the Walled City at twilight. Lahore Nights delivers an intoxicating aura of black saffron, supple leather, dark Indonesian patchouli, and smoky vetiver.",
      fragranceFamily: "Spicy Leather",
      topNotes: "Black Saffron, Juniper Berries, Grapefruit",
      middleNotes: "Tuscan Leather, Black Violet, Clary Sage",
      baseNotes: "Indonesian Patchouli, Vetiver, Dark Amber",
      gender: "MEN" as const,
      status: "ACTIVE" as const,
      isFeatured: true,
      isBestseller: true,
      categorySlug: "oriental-oud",
      variants: [
        { sku: "LN-30", size: "30ml", price: 5500.00, compareAtPrice: 6500.00, stock: 50 },
        { sku: "LN-50", size: "50ml", price: 8500.00, compareAtPrice: 9900.00, stock: 30 },
        { sku: "LN-100", size: "100ml", price: 14800.00, compareAtPrice: 17000.00, stock: 20 },
      ],
      image: {
        publicId: "ameer-perfumes/products/lahore-nights-main",
        url: "https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=800&q=80",
        altText: "Lahore Nights Luxury Perfume Bottle",
      },
    },
    {
      name: "Sultan Attar",
      slug: "sultan-attar",
      shortDescription: "Pure concentrated artisanal perfume oil steeped in royal Taif rose and aged white ambergris.",
      description:
        "Sultan Attar is hand-poured into heavy faceted crystal flacons. Formulated at 40% Extrait concentration with zero alcohol for intimate projection and legendary longevity. Notes of royal Taif rose petals, Mysore sandalwood, and warm golden ambergris.",
      fragranceFamily: "Attar & Pure Oils",
      topNotes: "Taif Rose, Persian Saffron, Bergamot Blossom",
      middleNotes: "Aged White Ambergris, Smoked Cardamom, Jasmine Sambac",
      baseNotes: "Mysore Sandalwood, Royal Musk, Dark Oud Resin",
      gender: "UNISEX" as const,
      status: "ACTIVE" as const,
      isFeatured: true,
      isBestseller: true,
      categorySlug: "attar-pure-oils",
      variants: [
        { sku: "SA-12", size: "12ml", price: 4200.00, compareAtPrice: 4900.00, stock: 40 },
        { sku: "SA-30", size: "30ml", price: 7200.00, compareAtPrice: 8200.00, stock: 25 },
        { sku: "SA-50", size: "50ml", price: 11500.00, compareAtPrice: 13000.00, stock: 15 },
      ],
      image: {
        publicId: "ameer-perfumes/products/sultan-attar-main",
        url: "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=800&q=80",
        altText: "Sultan Attar Luxury Perfume Flacon",
      },
    },
  ];

  for (const prod of products) {
    const { categorySlug, variants, image, ...prodData } = prod;
    const categoryId = categoryMap.get(categorySlug);

    const productRecord = await prisma.product.upsert({
      where: { slug: prod.slug },
      update: prodData,
      create: prodData,
    });

    // Link category
    if (categoryId) {
      await prisma.productCategory.upsert({
        where: {
          productId_categoryId: {
            productId: productRecord.id,
            categoryId,
          },
        },
        update: {},
        create: {
          productId: productRecord.id,
          categoryId,
        },
      });
    }

    // Link image
    const existingImage = await prisma.productImage.findFirst({
      where: { productId: productRecord.id, publicId: image.publicId },
    });
    if (!existingImage) {
      await prisma.productImage.create({
        data: {
          productId: productRecord.id,
          publicId: image.publicId,
          url: image.url,
          altText: image.altText,
          isPrimary: true,
          displayOrder: 0,
        },
      });
    }

    // Variants and initial stock movements
    for (const v of variants) {
      const variantRecord = await prisma.productVariant.upsert({
        where: { sku: v.sku },
        update: {
          size: v.size,
          price: v.price,
          compareAtPrice: v.compareAtPrice,
          stockQuantity: v.stock,
          isAvailable: true,
        },
        create: {
          productId: productRecord.id,
          sku: v.sku,
          size: v.size,
          price: v.price,
          compareAtPrice: v.compareAtPrice,
          stockQuantity: v.stock,
          isAvailable: true,
        },
      });

      // Record opening inventory movement if not already recorded
      const existingMovement = await prisma.inventoryMovement.findFirst({
        where: { variantId: variantRecord.id, type: "OPENING" },
      });
      if (!existingMovement) {
        await prisma.inventoryMovement.create({
          data: {
            variantId: variantRecord.id,
            type: "OPENING",
            quantityChange: v.stock,
            quantityAfter: v.stock,
            reason: "Initial warehouse inventory load",
          },
        });
      }
    }
  }

  // 5. Promotional Coupons
  console.log("-> Seeding introductory coupons...");
  const coupons = [
    {
      code: "AMEERFIRST",
      description: "Welcome discount for first-time customers",
      discountType: "PERCENTAGE" as const,
      discountValue: 10.00, // 10%
      minOrderAmount: 3000.00,
      maxDiscountAmount: 2000.00,
      perUserLimit: 1,
      usageLimit: 1000,
      startsAt: new Date(),
      expiresAt: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000), // 1 year
      isActive: true,
    },
    {
      code: "EIDLUXURY",
      description: "Exclusive festive celebration discount",
      discountType: "FIXED" as const,
      discountValue: 1000.00, // Rs. 1000 off
      minOrderAmount: 8000.00,
      maxDiscountAmount: 1000.00,
      perUserLimit: 1,
      usageLimit: 500,
      startsAt: new Date(),
      expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000), // 90 days
      isActive: true,
    },
  ];

  for (const c of coupons) {
    await prisma.coupon.upsert({
      where: { code: c.code },
      update: c,
      create: c,
    });
  }

  // 6. Homepage Promotional Banner
  console.log("-> Seeding hero banner...");
  const existingBanner = await prisma.banner.findFirst({ where: { title: "Artisanal Royal Collection" } });
  if (!existingBanner) {
    await prisma.banner.create({
      data: {
        title: "Artisanal Royal Collection",
        subtitle: "Discover high-concentration Extrait de Parfum crafted for timeless sillage.",
        linkUrl: "/shop",
        imageUrl: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1600&q=80",
        publicId: "ameer-perfumes/banners/hero-royal-collection",
        displayOrder: 1,
        isActive: true,
      },
    });
  }

  console.log("✅ Seed completed successfully!");
}

main()
  .catch((e) => {
    console.error("❌ Seed error:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
