"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import {
  Plus,
  Trash2,
  Upload,
  Star,
  Check,
  AlertCircle,
  Loader2,
  Sparkles,
} from "lucide-react";

interface VariantState {
  id?: string;
  sku: string;
  size: string;
  price: number;
  compareAtPrice?: number | null;
  stockQuantity: number;
  isAvailable: boolean;
}

interface ImageState {
  id?: string;
  publicId: string;
  url: string;
  altText?: string | null;
  isPrimary: boolean;
  displayOrder: number;
}

interface CategoryOption {
  id: string;
  name: string;
  slug: string;
}

interface ProductFormProps {
  initialData?: {
    id: string;
    name: string;
    slug: string;
    shortDescription?: string | null;
    description: string;
    brand: string;
    fragranceFamily?: string | null;
    topNotes?: string | null;
    middleNotes?: string | null;
    baseNotes?: string | null;
    gender: "UNISEX" | "MEN" | "WOMEN";
    status: "DRAFT" | "ACTIVE" | "ARCHIVED";
    isFeatured: boolean;
    isBestseller: boolean;
    seoTitle?: string | null;
    seoDescription?: string | null;
    categories: { categoryId: string }[];
    variants: VariantState[];
    images: ImageState[];
  };
  categories: CategoryOption[];
}

export function ProductForm({ initialData, categories }: ProductFormProps) {
  const router = useRouter();
  const isEditing = Boolean(initialData);

  // Form State
  const [name, setName] = useState(initialData?.name || "");
  const [slug, setSlug] = useState(initialData?.slug || "");
  const [brand, setBrand] = useState(initialData?.brand || "Ameer Perfumes");
  const [shortDescription, setShortDescription] = useState(initialData?.shortDescription || "");
  const [description, setDescription] = useState(initialData?.description || "");
  const [fragranceFamily, setFragranceFamily] = useState(initialData?.fragranceFamily || "");
  const [gender, setGender] = useState<"UNISEX" | "MEN" | "WOMEN">(initialData?.gender || "UNISEX");
  const [status, setStatus] = useState<"DRAFT" | "ACTIVE" | "ARCHIVED">(initialData?.status || "DRAFT");
  const [isFeatured, setIsFeatured] = useState(initialData?.isFeatured || false);
  const [isBestseller, setIsBestseller] = useState(initialData?.isBestseller || false);

  // Notes Pyramid
  const [topNotes, setTopNotes] = useState(initialData?.topNotes || "");
  const [middleNotes, setMiddleNotes] = useState(initialData?.middleNotes || "");
  const [baseNotes, setBaseNotes] = useState(initialData?.baseNotes || "");

  // Categories
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>(
    initialData?.categories?.map((c) => c.categoryId) || []
  );

  // SEO
  const [seoTitle, setSeoTitle] = useState(initialData?.seoTitle || "");
  const [seoDescription, setSeoDescription] = useState(initialData?.seoDescription || "");

  // Variants
  const [variants, setVariants] = useState<VariantState[]>(
    initialData?.variants && initialData.variants.length > 0
      ? initialData.variants
      : [
          {
            sku: "",
            size: "50ml",
            price: 8500,
            compareAtPrice: 10500,
            stockQuantity: 25,
            isAvailable: true,
          },
        ]
  );

  // Images
  const [images, setImages] = useState<ImageState[]>(initialData?.images || []);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [manualImageUrl, setManualImageUrl] = useState("");
  const [manualPublicId, setManualPublicId] = useState("");

  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  // Slug generator helper
  const handleGenerateSlug = () => {
    const generated = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");
    setSlug(generated);
  };

  // Category toggle
  const toggleCategory = (catId: string) => {
    setSelectedCategoryIds((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  // Variant operations
  const addVariant = () => {
    const count = variants.length + 1;
    setVariants((prev) => [
      ...prev,
      {
        sku: slug ? `${slug.toUpperCase()}-${count * 50}ML` : `AMEER-VAR-${count}`,
        size: count === 1 ? "30ml" : count === 2 ? "50ml" : "100ml",
        price: 9500,
        compareAtPrice: null,
        stockQuantity: 20,
        isAvailable: true,
      },
    ]);
  };

  const updateVariant = <K extends keyof VariantState>(
    index: number,
    field: K,
    value: VariantState[K]
  ) => {
    setVariants((prev) => {
      const copy = [...prev];
      copy[index] = { ...copy[index], [field]: value };
      return copy;
    });
  };

  const removeVariant = (index: number) => {
    if (variants.length <= 1) {
      toast.error("At least one variant is required.");
      return;
    }
    setVariants((prev) => prev.filter((_, i) => i !== index));
  };

  // Cloudinary Direct Browser Upload
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingImage(true);
      // 1. Get upload signature from server
      const signRes = await fetch("/api/upload/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder: "ameer-perfumes/products" }),
      });

      const signData = await signRes.json();
      if (!signRes.ok) {
        throw new Error(signData.error?.message || "Failed to sign upload request");
      }

      const { signature, timestamp, apiKey, folder, cloudName } = signData.data;

      // 2. Upload file directly to Cloudinary REST API
      const formData = new FormData();
      formData.append("file", file);
      formData.append("api_key", apiKey);
      formData.append("timestamp", timestamp.toString());
      formData.append("signature", signature);
      formData.append("folder", folder);

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
        {
          method: "POST",
          body: formData,
        }
      );

      const uploadData = await uploadRes.json();
      if (!uploadRes.ok) {
        throw new Error(uploadData.error?.message || "Cloudinary upload failed");
      }

      // 3. Add to images state
      setImages((prev) => [
        ...prev,
        {
          publicId: uploadData.public_id,
          url: uploadData.secure_url,
          altText: name || "Ameer Perfume Flacon",
          isPrimary: prev.length === 0,
          displayOrder: prev.length,
        },
      ]);

      toast.success("Image uploaded successfully.");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      toast.error(msg);
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  };

  // Add image manually via URL
  const handleAddManualImage = () => {
    if (!manualImageUrl) {
      toast.error("Image URL is required");
      return;
    }
    const publicId = manualPublicId || `manual-${Date.now()}`;
    setImages((prev) => [
      ...prev,
      {
        publicId,
        url: manualImageUrl,
        altText: name || "Fragrance Flacon",
        isPrimary: prev.length === 0,
        displayOrder: prev.length,
      },
    ]);
    setManualImageUrl("");
    setManualPublicId("");
    toast.success("Image added to gallery");
  };

  const setPrimaryImage = (index: number) => {
    setImages((prev) =>
      prev.map((img, i) => ({
        ...img,
        isPrimary: i === index,
      }))
    );
  };

  const removeImage = (index: number) => {
    setImages((prev) => {
      const copy = prev.filter((_, i) => i !== index);
      if (copy.length > 0 && !copy.some((img) => img.isPrimary)) {
        copy[0].isPrimary = true;
      }
      return copy;
    });
  };

  // Form Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors([]);

    // Client Validation
    const localErrors: string[] = [];
    if (!name.trim()) localErrors.push("Product name is required.");
    if (!slug.trim()) localErrors.push("Slug is required.");
    if (!description.trim() || description.length < 10) {
      localErrors.push("Description must be at least 10 characters.");
    }
    if (variants.length === 0) {
      localErrors.push("At least one variant is required.");
    }
    for (const v of variants) {
      if (!v.sku.trim()) localErrors.push("Every variant must have an SKU.");
      if (!v.size.trim()) localErrors.push("Every variant must have a size.");
      if (v.price <= 0) localErrors.push("Variant price must be greater than 0.");
    }

    if (localErrors.length > 0) {
      setErrors(localErrors);
      window.scrollTo({ top: 0, behavior: "smooth" });
      return;
    }

    try {
      setSaving(true);

      const payload = {
        name,
        slug,
        brand,
        shortDescription: shortDescription || null,
        description,
        fragranceFamily: fragranceFamily || null,
        topNotes: topNotes || null,
        middleNotes: middleNotes || null,
        baseNotes: baseNotes || null,
        gender,
        status,
        isFeatured,
        isBestseller,
        seoTitle: seoTitle || null,
        seoDescription: seoDescription || null,
        categoryIds: selectedCategoryIds,
        variants: variants.map((v) => ({
          ...(v.id ? { id: v.id } : {}),
          sku: v.sku.toUpperCase(),
          size: v.size,
          price: Number(v.price),
          compareAtPrice: v.compareAtPrice ? Number(v.compareAtPrice) : null,
          stockQuantity: Number(v.stockQuantity),
          isAvailable: v.isAvailable,
        })),
        images: images.map((img, idx) => ({
          ...(img.id ? { id: img.id } : {}),
          publicId: img.publicId,
          url: img.url,
          altText: img.altText || name,
          isPrimary: img.isPrimary,
          displayOrder: idx,
        })),
      };

      const endpoint = isEditing
        ? `/api/admin/products/${initialData!.id}`
        : `/api/admin/products`;

      const method = isEditing ? "PUT" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (!res.ok) {
        if (data.error?.details && Array.isArray(data.error.details)) {
          setErrors(data.error.details.map((d: { field: string; message: string }) => `${d.field}: ${d.message}`));
        } else {
          setErrors([data.error?.message || "Failed to save product"]);
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      toast.success(
        isEditing
          ? `Product "${name}" updated successfully.`
          : `Product "${name}" created successfully.`
      );

      router.push("/admin/products");
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "An unexpected error occurred";
      setErrors([msg]);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-8 pb-16">
      {/* Top Error Alert */}
      {errors.length > 0 && (
        <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-sm text-red-600 text-xs space-y-1">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4" />
            Please address the following validation issues:
          </div>
          <ul className="list-disc list-inside space-y-0.5 ml-1">
            {errors.map((err, idx) => (
              <li key={idx}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Basic Information */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-foreground">
            Basic Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1.5 font-medium">
                Fragrance Name *
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Imperial Oud Royale"
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs uppercase tracking-wider text-muted-foreground font-medium">
                  URL Slug *
                </label>
                <button
                  type="button"
                  onClick={handleGenerateSlug}
                  className="text-[11px] text-gold-dark hover:underline flex items-center gap-1 font-medium"
                >
                  <Sparkles className="w-3 h-3" />
                  Auto-generate
                </button>
              </div>
              <Input
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="e.g. imperial-oud-royale"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1.5 font-medium">
                Brand / Maison
              </label>
              <Input
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Ameer Perfumes"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1.5 font-medium">
                Gender Classification
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as "UNISEX" | "MEN" | "WOMEN")}
                className="w-full h-11 border border-border bg-background px-3 text-xs uppercase tracking-wider focus:outline-none focus:border-gold"
              >
                <option value="UNISEX">Unisex</option>
                <option value="MEN">Men</option>
                <option value="WOMEN">Women</option>
              </select>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1.5 font-medium">
                Publishing Status
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "DRAFT" | "ACTIVE" | "ARCHIVED")}
                className="w-full h-11 border border-border bg-background px-3 text-xs uppercase tracking-wider focus:outline-none focus:border-gold"
              >
                <option value="DRAFT">Draft (Hidden)</option>
                <option value="ACTIVE">Active (Live in Store)</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1.5 font-medium">
              Short Description / Tagline
            </label>
            <Input
              value={shortDescription}
              onChange={(e) => setShortDescription(e.target.value)}
              placeholder="e.g. A majestic fusion of royal Cambodian oud and Bulgarian damask rose."
            />
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1.5 font-medium">
              Full Olfactory Narrative & Description *
            </label>
            <Textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the perfume inspiration, longevity, sillage, and character in detail..."
              required
            />
          </div>

          {/* Visibility Badges */}
          <div className="flex flex-wrap gap-6 pt-2">
            <label className="flex items-center gap-2 cursor-pointer text-xs uppercase tracking-wider font-medium">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="w-4 h-4 accent-gold"
              />
              <span>Featured on Homepage</span>
            </label>

            <label className="flex items-center gap-2 cursor-pointer text-xs uppercase tracking-wider font-medium">
              <input
                type="checkbox"
                checked={isBestseller}
                onChange={(e) => setIsBestseller(e.target.checked)}
                className="w-4 h-4 accent-gold"
              />
              <span>Mark as Bestseller</span>
            </label>
          </div>
        </CardContent>
      </Card>

      {/* Olfactory Notes Pyramid */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-foreground">
            Olfactory Notes & Fragrance Family
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1.5 font-medium">
              Fragrance Family
            </label>
            <Input
              value={fragranceFamily}
              onChange={(e) => setFragranceFamily(e.target.value)}
              placeholder="e.g. Oriental Woody, Amber Floral, Fresh Citrus"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1.5 font-medium">
                Top Notes (Opening)
              </label>
              <Input
                value={topNotes}
                onChange={(e) => setTopNotes(e.target.value)}
                placeholder="e.g. Bergamot, Saffron, Cardamom"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1.5 font-medium">
                Heart / Middle Notes
              </label>
              <Input
                value={middleNotes}
                onChange={(e) => setMiddleNotes(e.target.value)}
                placeholder="e.g. Taif Rose, Jasmine, Amber"
              />
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1.5 font-medium">
                Base Notes (Dry Down)
              </label>
              <Input
                value={baseNotes}
                onChange={(e) => setBaseNotes(e.target.value)}
                placeholder="e.g. Cambodian Oud, White Musk, Patchouli"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Categories */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-foreground">
            Categories & Collections
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {categories.map((c) => {
              const isChecked = selectedCategoryIds.includes(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleCategory(c.id)}
                  className={`flex items-center justify-between p-3 border text-xs tracking-wider uppercase font-medium rounded-sm transition-colors text-left ${
                    isChecked
                      ? "border-gold bg-gold/10 text-foreground font-semibold"
                      : "border-border bg-background text-muted-foreground hover:bg-surface-warm"
                  }`}
                >
                  <span>{c.name}</span>
                  {isChecked && <Check className="w-4 h-4 text-gold shrink-0" />}
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Product Variants (Sizes, Pricing, Stock) */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-foreground">
              Sizes, Pricing & Inventory Variants *
            </CardTitle>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Each bottle size must have a unique SKU, price in PKR, and stock level.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={addVariant}
            className="gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Variant
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          {variants.map((v, idx) => (
            <div
              key={idx}
              className="p-4 border border-border bg-surface-warm/40 rounded-sm space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wider text-foreground">
                  Variant #{idx + 1} — {v.size || "New Size"}
                </span>
                {variants.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeVariant(idx)}
                    className="text-red-500 hover:text-red-700 text-xs flex items-center gap-1 uppercase tracking-wider"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-muted-foreground mb-1">
                    SKU *
                  </label>
                  <Input
                    value={v.sku}
                    onChange={(e) => updateVariant(idx, "sku", e.target.value.toUpperCase())}
                    placeholder="AMEER-OUD-50"
                    className="h-9 text-xs"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-muted-foreground mb-1">
                    Size / Volume *
                  </label>
                  <Input
                    value={v.size}
                    onChange={(e) => updateVariant(idx, "size", e.target.value)}
                    placeholder="50ml"
                    className="h-9 text-xs"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-muted-foreground mb-1">
                    Price (PKR) *
                  </label>
                  <Input
                    type="number"
                    value={v.price}
                    onChange={(e) => updateVariant(idx, "price", parseFloat(e.target.value) || 0)}
                    placeholder="8500"
                    className="h-9 text-xs"
                    min="1"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-muted-foreground mb-1">
                    Compare At (PKR)
                  </label>
                  <Input
                    type="number"
                    value={v.compareAtPrice || ""}
                    onChange={(e) =>
                      updateVariant(
                        idx,
                        "compareAtPrice",
                        e.target.value ? parseFloat(e.target.value) : null
                      )
                    }
                    placeholder="10500"
                    className="h-9 text-xs"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase tracking-wider text-muted-foreground mb-1">
                    Stock Units *
                  </label>
                  <Input
                    type="number"
                    value={v.stockQuantity}
                    onChange={(e) =>
                      updateVariant(idx, "stockQuantity", parseInt(e.target.value, 10) || 0)
                    }
                    placeholder="20"
                    className="h-9 text-xs"
                    min="0"
                    required
                  />
                </div>

                <div className="flex items-center pt-5">
                  <label className="flex items-center gap-2 cursor-pointer text-xs uppercase tracking-wider">
                    <input
                      type="checkbox"
                      checked={v.isAvailable}
                      onChange={(e) => updateVariant(idx, "isAvailable", e.target.checked)}
                      className="w-4 h-4 accent-gold"
                    />
                    <span>Available</span>
                  </label>
                </div>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Cloudinary Image Management */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-foreground">
            Flacon Photography & Cloudinary Media
          </CardTitle>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Upload images directly to Cloudinary or specify external image URLs.
          </p>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Upload Area */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Direct Cloudinary upload */}
            <div className="border-2 border-dashed border-border rounded-sm p-6 text-center hover:border-gold transition-colors">
              <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
              <div className="text-xs uppercase tracking-wider font-semibold text-foreground mb-1">
                Direct Cloudinary Upload
              </div>
              <p className="text-[11px] text-muted-foreground mb-4">
                Securely signed serverless browser upload
              </p>
              <label className="cursor-pointer">
                <span className="inline-flex items-center gap-2 px-4 py-2 border border-border bg-background text-xs uppercase tracking-wider hover:border-gold transition-colors">
                  {uploadingImage ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin text-gold" />
                      Uploading...
                    </>
                  ) : (
                    "Select Photo"
                  )}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  disabled={uploadingImage}
                  className="hidden"
                />
              </label>
            </div>

            {/* Manual Image URL */}
            <div className="border border-border p-4 rounded-sm space-y-3 bg-surface-warm/40">
              <div className="text-xs uppercase tracking-wider font-semibold text-foreground">
                Or Add Photo by URL
              </div>
              <Input
                value={manualImageUrl}
                onChange={(e) => setManualImageUrl(e.target.value)}
                placeholder="https://images.unsplash.com/... or Cloudinary URL"
                className="h-9 text-xs"
              />
              <Input
                value={manualPublicId}
                onChange={(e) => setManualPublicId(e.target.value)}
                placeholder="Cloudinary Public ID (optional)"
                className="h-9 text-xs"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleAddManualImage}
                className="w-full text-xs"
              >
                Add Image to Gallery
              </Button>
            </div>
          </div>

          {/* Image Gallery List */}
          {images.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-4">
              {images.map((img, idx) => (
                <div
                  key={idx}
                  className={`relative group border overflow-hidden rounded-sm ${
                    img.isPrimary ? "border-gold ring-2 ring-gold/40" : "border-border"
                  }`}
                >
                  <div className="relative aspect-3/4 bg-surface-warm">
                    <Image
                      src={img.url}
                      alt={img.altText || "Perfume Image"}
                      fill
                      className="object-cover"
                    />
                  </div>

                  {/* Primary indicator */}
                  {img.isPrimary && (
                    <div className="absolute top-1.5 left-1.5 bg-gold text-charcoal px-1.5 py-0.5 rounded text-[9px] uppercase tracking-widest font-semibold flex items-center gap-1">
                      <Star className="w-2.5 h-2.5 fill-current" />
                      Cover
                    </div>
                  )}

                  {/* Actions overlay */}
                  <div className="p-1.5 bg-background border-t border-border flex items-center justify-between text-[11px]">
                    {!img.isPrimary && (
                      <button
                        type="button"
                        onClick={() => setPrimaryImage(idx)}
                        className="text-muted-foreground hover:text-gold-dark text-[10px] uppercase font-medium"
                      >
                        Set Cover
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => removeImage(idx)}
                      className="text-red-500 hover:text-red-700 ml-auto p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* SEO */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm font-semibold uppercase tracking-wider text-foreground">
            Search Engine Optimization (SEO)
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1.5 font-medium">
              Meta Title
            </label>
            <Input
              value={seoTitle}
              onChange={(e) => setSeoTitle(e.target.value)}
              placeholder="e.g. Imperial Oud Royale | Luxury Perfume in Pakistan"
            />
          </div>

          <div>
            <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1.5 font-medium">
              Meta Description
            </label>
            <Textarea
              rows={2}
              value={seoDescription}
              onChange={(e) => setSeoDescription(e.target.value)}
              placeholder="e.g. Discover Imperial Oud Royale by Ameer Perfumes. Crafted with pure Cambodian agarwood..."
            />
          </div>
        </CardContent>
      </Card>

      {/* Action Bar */}
      <div className="flex items-center justify-end gap-4 sticky bottom-4 bg-background/95 backdrop-blur-md p-4 border border-border rounded-sm shadow-lg z-20">
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/admin/products")}
          disabled={saving}
        >
          Cancel
        </Button>
        <Button type="submit" variant="gold" disabled={saving} className="gap-2 min-w-40">
          {saving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Saving...
            </>
          ) : isEditing ? (
            "Update Perfume"
          ) : (
            "Publish Creation"
          )}
        </Button>
      </div>
    </form>
  );
}
