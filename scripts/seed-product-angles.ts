import "dotenv/config";
import { prisma } from "../src/lib/prisma";

interface AngleImageDef {
  publicId: string;
  url: string;
  altText: string;
}

const productAngleMap: Record<string, [AngleImageDef, AngleImageDef]> = {
  "lahore-nights": [
    {
      publicId: "ameer-perfumes/lahore-nights-angle-2",
      url: "https://images.unsplash.com/photo-1587017539504-67cfbddac569?auto=format&fit=crop&w=1200&q=85",
      altText: "Lahore Nights — Flacon Cap & Atomizer Profile",
    },
    {
      publicId: "ameer-perfumes/lahore-nights-angle-3",
      url: "https://images.unsplash.com/photo-1616949755610-8c9bbc08f138?auto=format&fit=crop&w=1200&q=85",
      altText: "Lahore Nights — Presentation Box & Flacon Setting",
    },
  ],
  "sultan-attar": [
    {
      publicId: "ameer-perfumes/sultan-attar-angle-2",
      url: "https://images.unsplash.com/photo-1563178406-4cdc2923acbc?auto=format&fit=crop&w=1200&q=85",
      altText: "Sultan Attar — Crystal Flacon & Pure Oil Wand",
    },
    {
      publicId: "ameer-perfumes/sultan-attar-angle-3",
      url: "https://images.unsplash.com/photo-1595425970377-c9703cf48b6d?auto=format&fit=crop&w=1200&q=85",
      altText: "Sultan Attar — Royal Velvet Box & Presentation",
    },
  ],
  "oud-royale": [
    {
      publicId: "ameer-perfumes/oud-royale-angle-2",
      url: "https://images.unsplash.com/photo-1547887537-6158d64c35b3?auto=format&fit=crop&w=1200&q=85",
      altText: "Oud Royale — Golden Flacon Cap & Shoulder Profile",
    },
    {
      publicId: "ameer-perfumes/oud-royale-angle-3",
      url: "https://images.unsplash.com/photo-1615397349754-cfa2066a298e?auto=format&fit=crop&w=1200&q=85",
      altText: "Oud Royale — Master Batch Box Presentation",
    },
  ],
  "velvet-amber": [
    {
      publicId: "ameer-perfumes/velvet-amber-angle-2",
      url: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1200&q=85",
      altText: "Velvet Amber — Flacon Profile & Warm Light Reflection",
    },
    {
      publicId: "ameer-perfumes/velvet-amber-angle-3",
      url: "https://images.unsplash.com/photo-1595425970377-c9703cf48b6d?auto=format&fit=crop&w=1200&q=85",
      altText: "Velvet Amber — Presentation Box & Seal",
    },
  ],
  "imperial-rose": [
    {
      publicId: "ameer-perfumes/imperial-rose-angle-2",
      url: "https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&w=1200&q=85",
      altText: "Imperial Rose — Damask Rose & Crystal Flacon Collar",
    },
    {
      publicId: "ameer-perfumes/imperial-rose-angle-3",
      url: "https://images.unsplash.com/photo-1563178406-4cdc2923acbc?auto=format&fit=crop&w=1200&q=85",
      altText: "Imperial Rose — Atelier Packaging & Presentation",
    },
  ],
  "oud": [
    {
      publicId: "ameer-perfumes/dhoon-desert-angle-2",
      url: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1200&q=85",
      altText: "Dhoon Desert — Sandstone Flacon Profile",
    },
    {
      publicId: "ameer-perfumes/dhoon-desert-angle-3",
      url: "https://images.unsplash.com/photo-1616949755610-8c9bbc08f138?auto=format&fit=crop&w=1200&q=85",
      altText: "Dhoon Desert — Velvet Presentation Box",
    },
  ],
  "9pm-ameer": [
    {
      publicId: "ameer-perfumes/9pm-angle-2",
      url: "https://images.unsplash.com/photo-1523293182086-7651a899d37f?auto=format&fit=crop&w=1200&q=85",
      altText: "9pm — Midnight Flacon Profile",
    },
    {
      publicId: "ameer-perfumes/9pm-angle-3",
      url: "https://images.unsplash.com/photo-1587017539504-67cfbddac569?auto=format&fit=crop&w=1200&q=85",
      altText: "9pm — Atomizer & Packaging Setting",
    },
  ],
};

async function main() {
  console.log("🌸 Seeding 2 additional angles for all Ameer Perfumes products...");

  const products = await prisma.product.findMany({
    include: { images: { orderBy: { displayOrder: "asc" } } },
  });

  for (const product of products) {
    const angles = productAngleMap[product.slug] || [
      {
        publicId: `ameer-perfumes/${product.slug}-angle-2`,
        url: "https://images.unsplash.com/photo-1587017539504-67cfbddac569?auto=format&fit=crop&w=1200&q=85",
        altText: `${product.name} — Flacon Cap & Atomizer Detail`,
      },
      {
        publicId: `ameer-perfumes/${product.slug}-angle-3`,
        url: "https://images.unsplash.com/photo-1616949755610-8c9bbc08f138?auto=format&fit=crop&w=1200&q=85",
        altText: `${product.name} — Luxury Presentation & Box`,
      },
    ];

    // If product only has 1 image, add angle 2 and angle 3
    if (product.images.length === 1) {
      console.log(`Adding 2 angles for ${product.name} (${product.slug})...`);
      await prisma.productImage.createMany({
        data: [
          {
            productId: product.id,
            publicId: angles[0].publicId,
            url: angles[0].url,
            altText: angles[0].altText,
            isPrimary: false,
            displayOrder: 1,
          },
          {
            productId: product.id,
            publicId: angles[1].publicId,
            url: angles[1].url,
            altText: angles[1].altText,
            isPrimary: false,
            displayOrder: 2,
          },
        ],
      });
    } else if (product.images.length === 2) {
      console.log(`Adding 3rd angle for ${product.name} (${product.slug})...`);
      await prisma.productImage.create({
        data: {
          productId: product.id,
          publicId: angles[1].publicId,
          url: angles[1].url,
          altText: angles[1].altText,
          isPrimary: false,
          displayOrder: 2,
        },
      });
    } else {
      console.log(`${product.name} already has ${product.images.length} images.`);
    }
  }

  const updatedProducts = await prisma.product.findMany({
    select: {
      name: true,
      slug: true,
      _count: { select: { images: true } },
    },
  });

  console.log("✅ Angle seeding complete! Current image counts per product:");
  console.table(updatedProducts);
}

main()
  .catch((e) => {
    console.error("Error seeding angles:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
