import { z } from "zod";

export const variantInputSchema = z.object({
  id: z.string().optional(),
  sku: z.string().trim().min(2, "SKU is required").toUpperCase(),
  size: z.string().trim().min(1, "Size is required (e.g. 30ml, 50ml, 100ml)"),
  price: z.number().positive("Price must be greater than 0"),
  compareAtPrice: z.number().positive().nullable().optional(),
  stockQuantity: z.number().int().min(0).default(999).optional(),
  isAvailable: z.boolean().default(true),
});

export const imageInputSchema = z.object({
  id: z.string().optional(),
  publicId: z.string().min(1, "Cloudinary public ID is required"),
  url: z.string().url("Valid image URL is required"),
  altText: z.string().optional().nullable(),
  isPrimary: z.boolean().default(false),
  displayOrder: z.number().int().default(0),
});

export const productSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters long"),
  slug: z
    .string()
    .trim()
    .min(2, "Slug must be at least 2 characters long")
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must only contain lowercase letters, numbers, and hyphens"),
  shortDescription: z.string().trim().optional().nullable(),
  description: z.string().trim().min(10, "Description must be at least 10 characters long"),
  brand: z.string().trim().default("Ameer Perfumes"),
  fragranceFamily: z.string().trim().optional().nullable(),
  topNotes: z.string().trim().optional().nullable(),
  middleNotes: z.string().trim().optional().nullable(),
  baseNotes: z.string().trim().optional().nullable(),
  extraNotes: z.string().trim().optional().nullable(),
  gender: z.enum(["UNISEX", "MEN", "WOMEN"]).default("UNISEX"),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]).default("DRAFT"),
  isFeatured: z.boolean().default(false),
  isBestseller: z.boolean().default(false),
  seoTitle: z.string().trim().optional().nullable(),
  seoDescription: z.string().trim().optional().nullable(),
  categoryIds: z.array(z.string()).default([]),
  variants: z.array(variantInputSchema).min(1, "At least one product variant (size & price) is required"),
  images: z.array(imageInputSchema).default([]),
});

export type ProductInput = z.infer<typeof productSchema>;

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Category name is required"),
  slug: z
    .string()
    .trim()
    .min(2)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must only contain lowercase letters and hyphens"),
  description: z.string().trim().optional().nullable(),
  imageUrl: z.string().url().optional().nullable(),
  parentId: z.string().optional().nullable(),
  displayOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
});

export type CategoryInput = z.infer<typeof categorySchema>;
