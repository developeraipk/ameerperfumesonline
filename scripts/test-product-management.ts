import { prisma } from "../src/lib/prisma";
import { ProductService } from "../src/services/product-service";
import { generateUploadSignature } from "../src/lib/cloudinary";
import { ProductStatus } from "@prisma/client";

async function runTests() {
  console.log("=================================================");
  console.log(" PHASE 5: PRODUCT MANAGEMENT & CLOUDINARY SUITE ");
  console.log("=================================================");

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string) {
    if (condition) {
      console.log(`[PASS] ${testName}`);
      passed++;
    } else {
      console.error(`[FAIL] ${testName}`);
      failed++;
    }
  }

  try {
    // 1. Cloudinary upload signature generation
    const sig = generateUploadSignature("ameer-perfumes/test-folder");
    assert(typeof sig.signature === "string" && sig.signature.length > 0, "Cloudinary signature generated");
    assert(sig.folder === "ameer-perfumes/test-folder", "Cloudinary folder matches target");
    assert(typeof sig.timestamp === "number" && sig.timestamp > 0, "Cloudinary timestamp generated");

    // 2. Fetch existing category for testing
    const category = await prisma.category.findFirst();
    assert(!!category, "Existing category found for product assignment");
    const categoryId = category!.id;

    // 3. Create a test product
    const testSlug = `test-perfume-${Date.now()}`;
    const testSku1 = `TST-50ML-${Date.now()}`;
    const testSku2 = `TST-100ML-${Date.now()}`;

    const createdProduct = await ProductService.createProduct({
      name: "Sultan Al Oud Test Edition",
      slug: testSlug,
      brand: "Ameer Perfumes",
      shortDescription: "A test perfume formulation",
      description: "An extraordinary test blend of rare Cambodian oud, amber, and Taif rose.",
      fragranceFamily: "Oriental Woody",
      topNotes: "Bergamot, Saffron",
      middleNotes: "Taif Rose, Amber",
      baseNotes: "Cambodian Oud, Sandalwood",
      gender: "UNISEX",
      status: "ACTIVE",
      isFeatured: true,
      isBestseller: false,
      seoTitle: "Sultan Al Oud Test Edition",
      seoDescription: "Buy Sultan Al Oud Test Edition luxury perfume.",
      categoryIds: [categoryId],
      variants: [
        {
          sku: testSku1,
          size: "50ml",
          price: 12500,
          compareAtPrice: 15000,
          stockQuantity: 15,
          isAvailable: true,
        },
        {
          sku: testSku2,
          size: "100ml",
          price: 21000,
          compareAtPrice: 25000,
          stockQuantity: 10,
          isAvailable: true,
        },
      ],
      images: [
        {
          publicId: `test-img-${Date.now()}`,
          url: "https://images.unsplash.com/photo-1594035910387-fea47794261f?q=80&w=800",
          altText: "Sultan Al Oud Flacon",
          isPrimary: true,
          displayOrder: 0,
        },
      ],
    });

    assert(createdProduct.slug === testSlug, "Product created with correct slug");
    assert(createdProduct.status === ProductStatus.ACTIVE, "Product status is ACTIVE");

    // 4. Verify variants and initial inventory movements
    const productWithVariants = await prisma.product.findUnique({
      where: { id: createdProduct.id },
      include: {
        variants: {
          include: { inventoryMovements: true },
        },
        images: true,
        categories: true,
      },
    });

    assert(productWithVariants?.variants.length === 2, "Product created exactly 2 variants");
    assert(productWithVariants?.images.length === 1, "Product created 1 image");
    assert(productWithVariants?.categories.length === 1, "Product assigned 1 category");

    const var1 = productWithVariants?.variants.find((v) => v.sku === testSku1);
    assert(var1?.stockQuantity === 15, "Variant 1 stock initialized to 15");
    assert(
      var1?.inventoryMovements[0]?.type === "OPENING" &&
        var1?.inventoryMovements[0]?.quantityChange === 15,
      "Initial OPENING inventory movement recorded for variant 1"
    );

    // 5. Verify audit log entry
    const createAudit = await prisma.auditLog.findFirst({
      where: { entityId: createdProduct.id, action: "PRODUCT_CREATE" },
    });
    assert(!!createAudit, "PRODUCT_CREATE audit log recorded");

    // 6. Test duplicate slug rejection
    let duplicateSlugRejected = false;
    try {
      await ProductService.createProduct({
        name: "Duplicate Slug Test",
        slug: testSlug,
        description: "Should fail because slug already exists in database.",
        brand: "Ameer Perfumes",
        gender: "UNISEX",
        status: "DRAFT",
        isFeatured: false,
        isBestseller: false,
        categoryIds: [],
        variants: [
          {
            sku: `DIFF-SKU-${Date.now()}`,
            size: "50ml",
            price: 5000,
            stockQuantity: 5,
            isAvailable: true,
          },
        ],
        images: [],
      });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      duplicateSlugRejected = msg.includes("already exists");
    }
    assert(duplicateSlugRejected, "Duplicate slug rejected with ConflictError");

    // 7. Test duplicate SKU rejection
    let duplicateSkuRejected = false;
    try {
      await ProductService.createProduct({
        name: "Duplicate SKU Test",
        slug: `unique-slug-${Date.now()}`,
        description: "Should fail because SKU already exists in database.",
        brand: "Ameer Perfumes",
        gender: "UNISEX",
        status: "DRAFT",
        isFeatured: false,
        isBestseller: false,
        categoryIds: [],
        variants: [
          {
            sku: testSku1, // Duplicate SKU
            size: "50ml",
            price: 5000,
            stockQuantity: 5,
            isAvailable: true,
          },
        ],
        images: [],
      });
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : String(e);
      duplicateSkuRejected = msg.includes("already exists");
    }
    assert(duplicateSkuRejected, "Duplicate SKU rejected with ConflictError");

    // 8. Test Product Update & Stock Adjustment
    const updated = await ProductService.updateProduct(createdProduct.id, {
      name: "Sultan Al Oud Imperial Edition (Updated)",
      slug: testSlug,
      brand: "Ameer Perfumes",
      shortDescription: "An updated formulation",
      description: "An even richer blend of rare Cambodian oud with aged amber notes.",
      gender: "UNISEX",
      status: "ACTIVE",
      isFeatured: true,
      isBestseller: true,
      categoryIds: [categoryId],
      variants: [
        {
          id: var1!.id,
          sku: testSku1,
          size: "50ml",
          price: 13900, // Price updated
          stockQuantity: 25, // Stock increased from 15 to 25 (+10)
          isAvailable: true,
        },
      ],
      images: [
        {
          publicId: `test-img-${Date.now()}`,
          url: "https://images.unsplash.com/photo-1594035910387-fea47794261f?q=80&w=800",
          isPrimary: true,
          displayOrder: 0,
        },
      ],
    });

    assert(
      updated.name === "Sultan Al Oud Imperial Edition (Updated)",
      "Product name updated successfully"
    );

    const adjustmentMovement = await prisma.inventoryMovement.findFirst({
      where: {
        variantId: var1!.id,
        type: "ADJUSTMENT_MANUAL",
      },
    });
    assert(
      adjustmentMovement?.quantityChange === 10 && adjustmentMovement?.quantityAfter === 25,
      "Manual stock level adjustment (+10) logged in inventory ledger"
    );

    // 9. Test Product Archive
    const archived = await ProductService.archiveProduct(createdProduct.id);
    assert(archived.status === ProductStatus.ARCHIVED, "Product status updated to ARCHIVED");

    const archiveAudit = await prisma.auditLog.findFirst({
      where: { entityId: createdProduct.id, action: "PRODUCT_ARCHIVE" },
    });
    assert(!!archiveAudit, "PRODUCT_ARCHIVE audit log recorded");

    // 10. Test Product Restore
    const restored = await ProductService.restoreProduct(createdProduct.id);
    assert(restored.status === ProductStatus.ACTIVE, "Product status restored to ACTIVE");

    const restoreAudit = await prisma.auditLog.findFirst({
      where: { entityId: createdProduct.id, action: "PRODUCT_RESTORE" },
    });
    assert(!!restoreAudit, "PRODUCT_RESTORE audit log recorded");

    // 11. Cleanup test product data
    await prisma.inventoryMovement.deleteMany({
      where: { variant: { productId: createdProduct.id } },
    });
    await prisma.auditLog.deleteMany({
      where: { entityId: createdProduct.id },
    });
    await prisma.productCategory.deleteMany({
      where: { productId: createdProduct.id },
    });
    await prisma.productImage.deleteMany({
      where: { productId: createdProduct.id },
    });
    await prisma.productVariant.deleteMany({
      where: { productId: createdProduct.id },
    });
    await prisma.product.delete({
      where: { id: createdProduct.id },
    });
    console.log("[INFO] Test product records and ledger movements cleaned up.");
  } catch (error) {
    console.error("Test execution encountered an error:", error);
    failed++;
  } finally {
    await prisma.$disconnect();
  }

  console.log("-------------------------------------------------");
  console.log(`Results: ${passed} passed, ${failed} failed`);
  console.log("=================================================");

  if (failed > 0) {
    process.exit(1);
  }
}

runTests();
