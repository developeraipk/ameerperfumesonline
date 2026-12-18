"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { toast } from "sonner";
import { optimizeCloudinaryUrl } from "@/lib/cloudinary-url";
import {
  Plus,
  Trash2,
  Upload,
  Star,
  AlertCircle,
  Loader2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Info,
  Link as LinkIcon,
  X,
  Wand2,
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
  categories?: CategoryOption[];
}

export function ProductForm({ initialData, categories = [] }: ProductFormProps) {
  const router = useRouter();
  const isEditing = Boolean(initialData);

  // Form State
  const [name, setName] = useState(initialData?.name || "");
  const [slug, setSlug] = useState(initialData?.slug || "");
  const [brand, setBrand] = useState(initialData?.brand || "Ameer Perfumes");
  const [shortDescription, setShortDescription] = useState(initialData?.shortDescription || "");
  const [description, setDescription] = useState(initialData?.description || "");
  const [gender, setGender] = useState<"UNISEX" | "MEN" | "WOMEN">(initialData?.gender || "UNISEX");
  const [status, setStatus] = useState<"DRAFT" | "ACTIVE" | "ARCHIVED">(initialData?.status || "ACTIVE");
  const [isFeatured, setIsFeatured] = useState(initialData?.isFeatured || false);
  const [isBestseller, setIsBestseller] = useState(initialData?.isBestseller || false);

  // Categories Selection (Fixed bug: Now interactive and persistent)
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
            stockQuantity: 999,
            isAvailable: true,
          },
        ]
  );

  // Images Studio State
  const [images, setImages] = useState<ImageState[]>(initialData?.images || []);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [uploadProgressText, setUploadProgressText] = useState<string | null>(null);

  // Inline URL input per slot (0 = Cover, 1 = Angle 1, 2 = Angle 2, "new" = Extra)
  const [activeUrlSlot, setActiveUrlSlot] = useState<number | "new" | null>(null);
  const [slotUrlInput, setSlotUrlInput] = useState("");
  const [slotUrlPreviewError, setSlotUrlPreviewError] = useState(false);

  // Bulk 3-URL studio mode modal
  const [showBulkUrlModal, setShowBulkUrlModal] = useState(false);
  const [bulkUrlCover, setBulkUrlCover] = useState("");
  const [bulkUrlAngle1, setBulkUrlAngle1] = useState("");
  const [bulkUrlAngle2, setBulkUrlAngle2] = useState("");

  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);

  const handleDeletePermanently = async () => {
    if (!initialData?.id) return;

    if (
      !confirm(
        `Are you sure you want to PERMANENTLY delete "${name || "this perfume"}"?\n\nThis will completely remove this perfume formulation, all its bottle variants, and images from the database.\n\nThis action CANNOT be undone.`
      )
    ) {
      return;
    }

    try {
      setDeleting(true);
      const res = await fetch(`/api/admin/products/${initialData.id}?permanent=true`, {
        method: "DELETE",
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to delete perfume");
      }

      toast.success("Perfume permanently deleted.");
      router.push("/admin/products");
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to delete perfume";
      toast.error(msg);
      setDeleting(false);
    }
  };

  const handleNameChange = (val: string) => {
    setName(val);
    if (!isEditing || !slug) {
      const generated = val
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-");
      setSlug(generated);
    }
  };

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
        stockQuantity: 999,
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
      toast.error("At least one size variant is required.");
      return;
    }
    setVariants((prev) => prev.filter((_, i) => i !== index));
  };

  // Normalize images: ensures Slot 1 is always the primary default display image with displayOrder: 0
  const normalizeImages = (list: ImageState[]): ImageState[] => {
    if (list.length === 0) return [];
    const primaryIndex = list.findIndex((img) => img.isPrimary);
    const targetPrimaryIdx = primaryIndex >= 0 ? primaryIndex : 0;

    const primary = list[targetPrimaryIdx];
    const rest = list.filter((_, i) => i !== targetPrimaryIdx);
    const reordered = [
      { ...primary, isPrimary: true },
      ...rest.map((img) => ({ ...img, isPrimary: false })),
    ];

    return reordered.map((img, idx) => ({
      ...img,
      displayOrder: idx,
    }));
  };

  // Upload multiple or single files directly to Cloudinary
  const handleUploadFiles = async (
    fileList: FileList | File[] | null,
    targetSlotIndex?: number
  ) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);

    try {
      setUploadingImage(true);
      setUploadProgressText("Authorizing Cloudinary upload...");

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

      const uploadedImages: ImageState[] = [];

      for (let i = 0; i < files.length; i++) {
        const file = files[i];
        setUploadProgressText(`Uploading ${i + 1} of ${files.length} (${file.name})...`);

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
          throw new Error(uploadData.error?.message || `Cloudinary upload failed for ${file.name}`);
        }

        uploadedImages.push({
          publicId: uploadData.public_id,
          url: uploadData.secure_url,
          altText: name || "Ameer Perfumes Flacon",
          isPrimary: false,
          displayOrder: 0,
        });
      }

      if (typeof targetSlotIndex === "number" && uploadedImages.length === 1) {
        // Direct slot replacement or placement
        setImages((prev) => {
          const next = [...prev];
          const newImg = uploadedImages[0];
          if (targetSlotIndex === 0) {
            const rest = next.length > 0 ? next.slice(1) : [];
            return normalizeImages([{ ...newImg, isPrimary: true }, ...rest]);
          } else if (targetSlotIndex === 1) {
            if (next.length === 0) return normalizeImages([newImg]);
            next[1] = newImg;
            return normalizeImages(next.filter(Boolean));
          } else if (targetSlotIndex === 2) {
            if (next.length === 0) return normalizeImages([newImg]);
            if (next.length === 1) {
              next[1] = {
                publicId: `angle-1-${Date.now()}`,
                url: newImg.url,
                altText: name || "Flacon Angle",
                isPrimary: false,
                displayOrder: 1,
              };
            }
            next[2] = newImg;
            return normalizeImages(next.filter(Boolean));
          } else {
            next[targetSlotIndex] = newImg;
            return normalizeImages(next.filter(Boolean));
          }
        });
        toast.success(
          targetSlotIndex === 0
            ? "★ Default Display Image uploaded and set as Main Cover."
            : `Angle View ${targetSlotIndex} uploaded successfully.`
        );
      } else {
        // Multi-file bulk upload
        setImages((prev) => {
          const combined = [...prev, ...uploadedImages];
          return normalizeImages(combined);
        });
        toast.success(`Successfully uploaded ${uploadedImages.length} perfume photo(s).`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Upload failed";
      toast.error(`${msg}. You can also use the "Paste URL" option below.`);
    } finally {
      setUploadingImage(false);
      setUploadProgressText(null);
    }
  };

  // Open inline URL input for a specific slot (0 = Cover, 1 = Angle 1, 2 = Angle 2, "new" = Extra)
  const openSlotUrlInput = (slotIndex: number | "new") => {
    setActiveUrlSlot(slotIndex);
    setSlotUrlInput("");
    setSlotUrlPreviewError(false);
  };

  // Apply URL directly to a slot
  const handleApplySlotUrl = (targetSlot: number | "new") => {
    const trimmed = slotUrlInput.trim();
    if (!trimmed) {
      toast.error("Please enter a valid image URL.");
      return;
    }

    if (!trimmed.startsWith("http://") && !trimmed.startsWith("https://")) {
      toast.error("Image URL must start with http:// or https://");
      return;
    }

    const newImg: ImageState = {
      publicId: `url-${Date.now()}`,
      url: trimmed,
      altText: name || "Ameer Perfumes Flacon",
      isPrimary: targetSlot === 0,
      displayOrder: typeof targetSlot === "number" ? targetSlot : images.length,
    };

    if (targetSlot === "new") {
      setImages((prev) => normalizeImages([...prev, newImg]));
      toast.success("New gallery photo added.");
    } else if (targetSlot === 0) {
      // Slot 1: Default Cover
      setImages((prev) => {
        const rest = prev.length > 0 ? prev.slice(1) : [];
        return normalizeImages([{ ...newImg, isPrimary: true }, ...rest]);
      });
      toast.success("★ Set as Default Display Image (Slot 1 Main Cover).");
    } else if (targetSlot === 1) {
      // Slot 2: Angle View 1
      setImages((prev) => {
        const copy = [...prev];
        if (copy.length === 0) return normalizeImages([newImg]);
        copy[1] = newImg;
        return normalizeImages(copy.filter(Boolean));
      });
      toast.success("Set as Angle View 1 (Bottle Detail).");
    } else if (targetSlot === 2) {
      // Slot 3: Angle View 2
      setImages((prev) => {
        const copy = [...prev];
        if (copy.length === 0) return normalizeImages([newImg]);
        if (copy.length === 1) {
          copy[1] = {
            publicId: `angle-1-${Date.now()}`,
            url: trimmed,
            altText: name || "Flacon Angle",
            isPrimary: false,
            displayOrder: 1,
          };
        }
        copy[2] = newImg;
        return normalizeImages(copy.filter(Boolean));
      });
      toast.success("Set as Angle View 2 (Packaging & Box).");
    }

    setSlotUrlInput("");
    setActiveUrlSlot(null);
    setSlotUrlPreviewError(false);
  };

  // Bulk 3-URL apply handler
  const handleApplyBulkUrls = () => {
    const trimmedCover = bulkUrlCover.trim();
    const trimmedAngle1 = bulkUrlAngle1.trim();
    const trimmedAngle2 = bulkUrlAngle2.trim();

    if (!trimmedCover && !trimmedAngle1 && !trimmedAngle2) {
      toast.error("Please enter at least one image URL.");
      return;
    }

    const validateUrl = (u: string) => u.startsWith("http://") || u.startsWith("https://");

    if (trimmedCover && !validateUrl(trimmedCover)) {
      toast.error("Cover URL must start with http:// or https://");
      return;
    }
    if (trimmedAngle1 && !validateUrl(trimmedAngle1)) {
      toast.error("Angle 1 URL must start with http:// or https://");
      return;
    }
    if (trimmedAngle2 && !validateUrl(trimmedAngle2)) {
      toast.error("Angle 2 URL must start with http:// or https://");
      return;
    }

    const newImages: ImageState[] = [];
    if (trimmedCover) {
      newImages.push({
        publicId: `cover-${Date.now()}`,
        url: trimmedCover,
        altText: `${name || "Ameer Perfume"} Flacon Cover`,
        isPrimary: true,
        displayOrder: 0,
      });
    }
    if (trimmedAngle1) {
      newImages.push({
        publicId: `angle1-${Date.now()}`,
        url: trimmedAngle1,
        altText: `${name || "Ameer Perfume"} Bottle Detail`,
        isPrimary: false,
        displayOrder: 1,
      });
    }
    if (trimmedAngle2) {
      newImages.push({
        publicId: `angle2-${Date.now()}`,
        url: trimmedAngle2,
        altText: `${name || "Ameer Perfume"} Presentation Box`,
        isPrimary: false,
        displayOrder: 2,
      });
    }

    const extraExisting = images.slice(3);
    setImages(normalizeImages([...newImages, ...extraExisting]));
    setShowBulkUrlModal(false);
    setBulkUrlCover("");
    setBulkUrlAngle1("");
    setBulkUrlAngle2("");
    toast.success(`Successfully set ${newImages.length} perfume photography view(s).`);
  };

  // Luxury Demo Views Loader
  const loadLuxuryDemoImages = () => {
    const demoImages: ImageState[] = [
      {
        publicId: `demo-cover-${Date.now()}`,
        url: "https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1200&q=85",
        altText: `${name || "Ameer Perfume"} Flacon Cover`,
        isPrimary: true,
        displayOrder: 0,
      },
      {
        publicId: `demo-angle1-${Date.now()}`,
        url: "https://images.unsplash.com/photo-1587017539504-67cfbddac569?auto=format&fit=crop&w=1200&q=85",
        altText: `${name || "Ameer Perfume"} Bottle Cap Detail`,
        isPrimary: false,
        displayOrder: 1,
      },
      {
        publicId: `demo-angle2-${Date.now()}`,
        url: "https://images.unsplash.com/photo-1616949755610-8c9bbc08f138?auto=format&fit=crop&w=1200&q=85",
        altText: `${name || "Ameer Perfume"} Presentation Box`,
        isPrimary: false,
        displayOrder: 2,
      },
    ];
    setImages(normalizeImages(demoImages));
    toast.success("Loaded 3 luxury demo views (Cover + Cap + Packaging).");
  };

  const setPrimaryImage = (index: number) => {
    setImages((prev) => {
      if (index < 0 || index >= prev.length) return prev;
      const target = prev[index];
      const rest = prev.filter((_, i) => i !== index);
      const updated = [
        { ...target, isPrimary: true },
        ...rest.map((img) => ({ ...img, isPrimary: false })),
      ].map((img, idx) => ({ ...img, displayOrder: idx }));

      toast.success("★ Set as Default Display Image (Main Cover for Storefront & Cards).");
      return updated;
    });
  };

  const moveImage = (index: number, direction: "prev" | "next") => {
    setImages((prev) => {
      const targetIdx = direction === "prev" ? index - 1 : index + 1;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[targetIdx];
      copy[targetIdx] = temp;

      return copy.map((img, idx) => ({
        ...img,
        isPrimary: idx === 0,
        displayOrder: idx,
      }));
    });
  };

  const removeImage = (index: number) => {
    setImages((prev) => {
      const copy = prev.filter((_, i) => i !== index);
      return normalizeImages(copy);
    });
    toast.info("Photo removed from perfume gallery.");
  };

  // Form Submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors([]);

    const localErrors: string[] = [];
    if (!name.trim()) localErrors.push("Product name is required.");
    if (!slug.trim()) localErrors.push("Slug is required.");
    if (!description.trim() || description.length < 10) {
      localErrors.push("Description must be at least 10 characters.");
    }
    if (variants.length === 0) {
      localErrors.push("At least one variant size is required.");
    }
    for (const v of variants) {
      if (!v.sku.trim()) localErrors.push("Every variant must have an SKU.");
      if (!v.size.trim()) localErrors.push("Every variant must have a size (e.g. 50ml).");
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
        fragranceFamily: null,
        topNotes: null,
        middleNotes: null,
        baseNotes: null,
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
          stockQuantity: Number(v.stockQuantity) || 999,
          isAvailable: v.isAvailable,
        })),
        images: images.map((img, idx) => ({
          ...(img.id ? { id: img.id } : {}),
          publicId: img.publicId,
          url: img.url,
          altText: img.altText || name,
          isPrimary: idx === 0,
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
          setErrors(
            data.error.details.map(
              (d: { field: string; message: string }) => `${d.field}: ${d.message}`
            )
          );
        } else {
          setErrors([data.error?.message || "Failed to save perfume"]);
        }
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }

      toast.success(
        isEditing
          ? `"${name}" updated successfully.`
          : `"${name}" created successfully.`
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
    <form onSubmit={handleSubmit} className="space-y-8 pb-20 font-sans text-neutral-900 dark:text-neutral-100">
      {/* Top Error Alert */}
      {errors.length > 0 && (
        <div className="p-4 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/40 rounded-xl text-red-600 dark:text-red-400 text-xs space-y-1.5">
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0" />
            Please resolve the following issues:
          </div>
          <ul className="list-disc list-inside space-y-0.5 ml-1">
            {errors.map((err, idx) => (
              <li key={idx}>{err}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Modern 2-Column Responsive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* ================= LEFT COLUMN: PRIMARY DETAILS (8 cols) ================= */}
        <div className="lg:col-span-8 space-y-8">
          {/* 1. General Information */}
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-7 shadow-xs space-y-5">
            <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
              General Information
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Fragrance Name *
                </label>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Imperial Oud Royale"
                  className="w-full h-11 px-3.5 text-sm bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white focus:border-neutral-900 transition"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-medium text-neutral-700 dark:text-neutral-300">
                    URL Slug *
                  </label>
                  <button
                    type="button"
                    onClick={handleGenerateSlug}
                    className="text-[11px] text-neutral-500 hover:text-neutral-900 dark:hover:text-white underline cursor-pointer"
                  >
                    Reset from name
                  </button>
                </div>
                <input
                  type="text"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="e.g. imperial-oud-royale"
                  className="w-full h-11 px-3.5 text-sm bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white focus:border-neutral-900 transition"
                  required
                />
                <p className="text-[11px] text-neutral-400 mt-1">
                  The page web address on your website: <span className="font-mono text-neutral-600 dark:text-neutral-300">/products/{slug || "perfume-name"}</span>
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Short Tagline
                </label>
                <input
                  type="text"
                  value={shortDescription}
                  onChange={(e) => setShortDescription(e.target.value)}
                  placeholder="e.g. A majestic fusion of royal Cambodian oud and Bulgarian damask rose."
                  className="w-full h-11 px-3.5 text-sm bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white focus:border-neutral-900 transition"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-neutral-700 dark:text-neutral-300 mb-1.5">
                  Full Olfactory Description *
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the fragrance inspiration, character, and longevity..."
                  className="w-full p-3.5 text-sm bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white focus:border-neutral-900 transition"
                  required
                />
              </div>
            </div>
          </div>

          {/* 2. Bottle Sizes, Pricing & Stock Variants */}
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-7 shadow-xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                  Sizes & Pricing
                </h2>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Manage individual bottle sizes, SKUs, and pricing.
                </p>
              </div>
              <button
                type="button"
                onClick={addVariant}
                className="h-9 px-4 rounded-full border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-medium inline-flex items-center gap-1.5 transition self-start sm:self-auto cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add size</span>
              </button>
            </div>

            <div className="space-y-4">
              {variants.map((v, idx) => (
                <div
                  key={idx}
                  className="p-5 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-neutral-50/50 dark:bg-neutral-800/20 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-neutral-900 dark:text-neutral-100 tracking-wide">
                      Size #{idx + 1} &mdash; {v.size || "New Size"}
                    </span>
                    {variants.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeVariant(idx)}
                        className="text-neutral-400 hover:text-red-600 transition-colors p-1 cursor-pointer"
                        title="Remove size"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                    <div>
                      <label className="block text-[11px] font-medium text-neutral-500 mb-1">
                        Bottle Size *
                      </label>
                      <input
                        type="text"
                        value={v.size}
                        onChange={(e) => updateVariant(idx, "size", e.target.value)}
                        placeholder="e.g. 50ml / 100ml / 30ml"
                        className="w-full h-10 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-neutral-500 mb-1">
                        SKU Reference *
                      </label>
                      <input
                        type="text"
                        value={v.sku}
                        onChange={(e) => updateVariant(idx, "sku", e.target.value.toUpperCase())}
                        placeholder="AMEER-OUD-50"
                        className="w-full h-10 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 uppercase focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-neutral-500 mb-1">
                        Price (PKR) *
                      </label>
                      <input
                        type="number"
                        value={v.price}
                        onChange={(e) =>
                          updateVariant(idx, "price", parseFloat(e.target.value) || 0)
                        }
                        placeholder="8500"
                        className="w-full h-10 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                        min="1"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-medium text-neutral-500 mb-1">
                        Compare At Price (PKR)
                      </label>
                      <input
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
                        className="w-full h-10 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                      />
                    </div>

                    <div className="flex items-center pt-5 sm:pt-6">
                      <label className="flex items-center gap-2 cursor-pointer text-xs text-neutral-700 dark:text-neutral-300">
                        <input
                          type="checkbox"
                          checked={v.isAvailable}
                          onChange={(e) => updateVariant(idx, "isAvailable", e.target.checked)}
                          className="w-4 h-4 rounded border-neutral-300 text-neutral-900 focus:ring-0 accent-neutral-900 cursor-pointer"
                        />
                        <span>Available for purchase</span>
                      </label>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 3. Media & Photography Studio (3 Essential Perfume Views) */}
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 sm:p-7 shadow-xs space-y-6">
            {/* Header with Title & Status Badge */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-neutral-200 dark:border-neutral-800">
              <div>
                <h2 className="text-base font-semibold text-neutral-900 dark:text-neutral-100">
                  Perfume Showcase Photography (3 Views)
                </h2>
                <p className="text-xs text-neutral-500 mt-1">
                  Three high-resolution perspectives: default cover flacon, bottle details, and luxury packaging.
                </p>
              </div>

              {/* Status Badge */}
              <div className="shrink-0">
                {images.length >= 3 ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>3 of 3 Views Configured</span>
                  </span>
                ) : images.length > 0 ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-700 dark:text-amber-300 text-xs font-medium">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-600" />
                    <span>{images.length}/3 Configured (Add {3 - images.length})</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 text-xs font-medium">
                    <Info className="w-3.5 h-3.5" />
                    <span>0/3 Views Configured</span>
                  </span>
                )}
              </div>
            </div>

            {/* Clean Studio Actions Toolbar */}
            <div className="p-4 sm:p-4.5 rounded-2xl bg-neutral-50/80 dark:bg-neutral-800/40 border border-neutral-200/80 dark:border-neutral-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-0.5">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-900 dark:text-neutral-100">
                    Fast Upload Studio
                  </h3>
                </div>
                <p className="text-xs text-neutral-500 dark:text-neutral-400">
                  Select 3 photos from your device, or paste web URLs for instant import.
                </p>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {/* Multi-File Upload Button */}
                <label className="cursor-pointer">
                  <span className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white dark:bg-white dark:hover:bg-neutral-100 dark:text-neutral-900 text-xs font-medium transition shadow-xs">
                    {uploadingImage ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>{uploadProgressText || "Uploading..."}</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-3.5 h-3.5" />
                        <span>Select 3 Files</span>
                      </>
                    )}
                  </span>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={(e) => {
                      if (e.target.files) handleUploadFiles(e.target.files);
                      e.target.value = "";
                    }}
                    disabled={uploadingImage}
                    className="hidden"
                  />
                </label>

                {/* Paste 3 URLs Modal Toggle */}
                <button
                  type="button"
                  onClick={() => setShowBulkUrlModal(!showBulkUrlModal)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white dark:bg-neutral-900 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-xs font-medium transition border border-neutral-200 dark:border-neutral-700 cursor-pointer shadow-2xs"
                >
                  <LinkIcon className="w-3.5 h-3.5 text-neutral-500" />
                  <span>{showBulkUrlModal ? "Close URLs" : "Paste 3 URLs"}</span>
                </button>

                {/* Quick Demo Views */}
                <button
                  type="button"
                  onClick={loadLuxuryDemoImages}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-neutral-500 hover:text-neutral-900 dark:hover:text-neutral-200 hover:bg-white/80 dark:hover:bg-neutral-800/80 text-xs font-medium transition border border-transparent hover:border-neutral-200 dark:hover:border-neutral-700 cursor-pointer"
                  title="Populate with 3 high-res luxury demo views for testing"
                >
                  <Wand2 className="w-3.5 h-3.5 text-amber-500" />
                  <span>Demo Photos</span>
                </button>
              </div>
            </div>

            {/* Bulk 3-URL Studio Drawer (Collapsible) */}
            {showBulkUrlModal && (
              <div className="p-5 rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50/60 dark:bg-neutral-800/30 space-y-4 shadow-sm animate-in fade-in-50 duration-200">
                <div className="flex items-center justify-between pb-2 border-b border-neutral-200 dark:border-neutral-700">
                  <div className="flex items-center gap-2">
                    <LinkIcon className="w-4 h-4 text-neutral-500" />
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-900 dark:text-neutral-100">
                      Paste 3 Image URLs
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowBulkUrlModal(false)}
                    className="text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 p-1 cursor-pointer"
                    title="Close"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                  {/* Cover URL */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-medium text-neutral-700 dark:text-neutral-300">
                      Slot 1: Default Cover URL *
                    </label>
                    <input
                      type="url"
                      value={bulkUrlCover}
                      onChange={(e) => setBulkUrlCover(e.target.value)}
                      placeholder="https://... (Cover)"
                      className="w-full h-9 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-amber-500"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleApplyBulkUrls();
                        }
                      }}
                    />
                    {bulkUrlCover.trim() && (
                      <div className="relative aspect-video w-full rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-900">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={bulkUrlCover.trim()} alt="Cover Preview" className="w-full h-full object-contain p-1" />
                      </div>
                    )}
                  </div>

                  {/* Angle 1 URL */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-medium text-neutral-700 dark:text-neutral-300">
                      Slot 2: Angle 1 (Bottle Detail)
                    </label>
                    <input
                      type="url"
                      value={bulkUrlAngle1}
                      onChange={(e) => setBulkUrlAngle1(e.target.value)}
                      placeholder="https://... (Angle 1)"
                      className="w-full h-9 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleApplyBulkUrls();
                        }
                      }}
                    />
                    {bulkUrlAngle1.trim() && (
                      <div className="relative aspect-video w-full rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-900">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={bulkUrlAngle1.trim()} alt="Angle 1 Preview" className="w-full h-full object-contain p-1" />
                      </div>
                    )}
                  </div>

                  {/* Angle 2 URL */}
                  <div className="space-y-1.5">
                    <label className="block text-[11px] font-medium text-neutral-700 dark:text-neutral-300">
                      Slot 3: Angle 2 (Box & Packaging)
                    </label>
                    <input
                      type="url"
                      value={bulkUrlAngle2}
                      onChange={(e) => setBulkUrlAngle2(e.target.value)}
                      placeholder="https://... (Angle 2)"
                      className="w-full h-9 px-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleApplyBulkUrls();
                        }
                      }}
                    />
                    {bulkUrlAngle2.trim() && (
                      <div className="relative aspect-video w-full rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-700 bg-neutral-100 dark:bg-neutral-900">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={bulkUrlAngle2.trim()} alt="Angle 2 Preview" className="w-full h-full object-contain p-1" />
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2">
                  <p className="text-[11px] text-neutral-500">
                    Links are validated and applied instantly to the 3 perspective slots.
                  </p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowBulkUrlModal(false)}
                      className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleApplyBulkUrls}
                      className="px-4 py-1.5 rounded-lg bg-neutral-900 hover:bg-black dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-black text-xs font-medium transition shadow-xs cursor-pointer"
                    >
                      Apply All 3 Views
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* The 3 Dedicated Angle Slots */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5 pt-1">
              {/* SLOT 1: DEFAULT DISPLAY IMAGE (MAIN COVER) */}
              <div
                className={`rounded-2xl border p-4 sm:p-5 flex flex-col justify-between transition-all duration-200 ${
                  images[0]
                    ? "bg-amber-500/[0.015] border-amber-400/60 dark:border-amber-500/40 ring-1 ring-amber-400/20"
                    : "bg-white dark:bg-neutral-900 border-neutral-200/90 dark:border-neutral-800 hover:border-amber-400/50"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 text-[11px] font-semibold tracking-wide">
                      <Star className="w-3 h-3 fill-amber-500 text-amber-500" />
                      <span>Default Cover</span>
                    </span>
                    <span className="text-[11px] font-medium text-neutral-400">
                      Slot 1
                    </span>
                  </div>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mb-3.5 line-clamp-1">
                    Primary storefront catalog & hero flacon view
                  </p>

                  {images[0] ? (
                    <div className="relative aspect-square w-full rounded-xl overflow-hidden border border-neutral-200/80 dark:border-neutral-800 bg-neutral-100/60 dark:bg-neutral-800/60 shadow-inner group">
                      <Image
                        src={optimizeCloudinaryUrl(images[0].url, 640)}
                        alt={images[0].altText || "Default Display Cover"}
                        fill
                        className="object-contain p-3 transition-transform duration-300 group-hover:scale-102"
                      />
                      <div className="absolute top-2.5 left-2.5 bg-black/75 backdrop-blur-md text-amber-300 px-2.5 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1 border border-white/10 shadow-xs">
                        <Star className="w-2.5 h-2.5 fill-amber-300 text-amber-300" />
                        <span>Main Cover</span>
                      </div>
                    </div>
                  ) : (
                    <label className="cursor-pointer block group">
                      <div className="aspect-square w-full rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-neutral-50/50 dark:bg-neutral-800/20 group-hover:bg-amber-500/[0.04] group-hover:border-amber-500/40 transition-all flex flex-col items-center justify-center p-5 text-center">
                        <div className="w-10 h-10 rounded-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 flex items-center justify-center mb-2.5 shadow-2xs group-hover:scale-105 group-hover:border-amber-500/30 transition-all">
                          <Upload className="w-4 h-4 text-neutral-500 group-hover:text-amber-600 transition-colors" />
                        </div>
                        <p className="text-xs font-semibold text-neutral-800 dark:text-neutral-200 group-hover:text-amber-700 dark:group-hover:text-amber-400 transition-colors">
                          Upload Cover Image
                        </p>
                        <p className="text-[11px] text-neutral-400 mt-0.5">
                          Click to browse or drop file
                        </p>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          if (e.target.files) handleUploadFiles(e.target.files, 0);
                          e.target.value = "";
                        }}
                        disabled={uploadingImage}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {/* Inline URL Input for Slot 1 */}
                {activeUrlSlot === 0 ? (
                  <div className="p-3 bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-300 dark:border-neutral-700 rounded-xl space-y-2 mt-3 animate-in fade-in-50 duration-150">
                    <div className="flex items-center justify-between text-[11px] font-medium text-neutral-700 dark:text-neutral-300">
                      <span>Cover Image URL</span>
                      <button
                        type="button"
                        onClick={() => setActiveUrlSlot(null)}
                        className="text-neutral-400 hover:text-neutral-600 cursor-pointer p-0.5"
                      >
                        ✕
                      </button>
                    </div>
                    <input
                      type="url"
                      value={slotUrlInput}
                      onChange={(e) => {
                        setSlotUrlInput(e.target.value);
                        setSlotUrlPreviewError(false);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleApplySlotUrl(0);
                        }
                      }}
                      placeholder="https://..."
                      className="w-full h-8 px-2.5 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-amber-500"
                      autoFocus
                    />
                    {slotUrlInput.trim() && (
                      <div className="relative aspect-video w-full rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={slotUrlInput.trim()}
                          alt="Preview"
                          className="w-full h-full object-contain p-1"
                          onError={() => setSlotUrlPreviewError(true)}
                        />
                        {slotUrlPreviewError && (
                          <div className="absolute inset-0 bg-red-950/80 text-white flex items-center justify-center text-[10px] p-2 text-center">
                            Unable to load image. Check the URL.
                          </div>
                        )}
                      </div>
                    )}
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleApplySlotUrl(0)}
                        className="flex-1 h-7 rounded-lg bg-neutral-900 hover:bg-black dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-medium transition cursor-pointer"
                      >
                        Set as Cover
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveUrlSlot(null);
                          setSlotUrlInput("");
                        }}
                        className="px-2.5 h-7 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3.5 pt-3 border-t border-neutral-100 dark:border-neutral-800/80 flex items-center gap-2">
                    <label className="flex-1 cursor-pointer">
                      <span className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-black dark:bg-neutral-100 dark:hover:bg-white dark:text-neutral-900 text-white text-xs font-medium transition shadow-2xs">
                        <Upload className="w-3.5 h-3.5" />
                        <span>{images[0] ? "Replace File" : "Upload File"}</span>
                      </span>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          if (e.target.files) handleUploadFiles(e.target.files, 0);
                          e.target.value = "";
                        }}
                        disabled={uploadingImage}
                        className="hidden"
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => openSlotUrlInput(0)}
                      className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-xs font-medium transition cursor-pointer flex items-center gap-1 shadow-2xs"
                      title="Paste image URL for Slot 1"
                    >
                      <LinkIcon className="w-3 h-3 text-neutral-500" />
                      <span>URL</span>
                    </button>
                    {images[0] && (
                      <button
                        type="button"
                        onClick={() => removeImage(0)}
                        className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-red-50 hover:text-red-600 hover:border-red-200 dark:hover:bg-red-950/40 transition text-neutral-400 cursor-pointer"
                        title="Remove Cover Photo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>

              {/* SLOT 2: ANGLE VIEW 1 (BOTTLE DETAIL & CAP) */}
              <div
                className={`rounded-2xl border p-4 sm:p-5 flex flex-col justify-between transition-all duration-200 ${
                  images[1]
                    ? "bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 ring-1 ring-neutral-200 dark:ring-neutral-800"
                    : "bg-white dark:bg-neutral-900 border-neutral-200/90 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-[11px] font-medium tracking-wide">
                      <span>Angle 1 · Bottle Detail</span>
                    </span>
                    <span className="text-[11px] font-medium text-neutral-400">Slot 2</span>
                  </div>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mb-3.5 line-clamp-1">
                    Detail & hover flip view in catalog cards
                  </p>

                  {images[1] ? (
                    <div className="relative aspect-square w-full rounded-xl overflow-hidden border border-neutral-200/80 dark:border-neutral-800 bg-neutral-100/60 dark:bg-neutral-800/60 shadow-inner group">
                      <Image
                        src={optimizeCloudinaryUrl(images[1].url, 640)}
                        alt={images[1].altText || "Angle 1"}
                        fill
                        className="object-contain p-3 transition-transform duration-300 group-hover:scale-102"
                      />
                      <div className="absolute top-2.5 left-2.5 bg-black/75 backdrop-blur-md text-neutral-200 px-2.5 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1 border border-white/10 shadow-xs">
                        <span>Angle 1</span>
                      </div>
                    </div>
                  ) : (
                    <label className="cursor-pointer block group">
                      <div className="aspect-square w-full rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-neutral-50/50 dark:bg-neutral-800/20 group-hover:bg-neutral-100/60 dark:group-hover:bg-neutral-800/40 transition-all flex flex-col items-center justify-center p-5 text-center">
                        <div className="w-10 h-10 rounded-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 flex items-center justify-center mb-2.5 shadow-2xs group-hover:scale-105 transition-all">
                          <Upload className="w-4 h-4 text-neutral-500" />
                        </div>
                        <p className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                          Upload Detail Angle
                        </p>
                        <p className="text-[11px] text-neutral-400 mt-0.5">
                          Cap, atomizer, or flacon side
                        </p>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          if (e.target.files) handleUploadFiles(e.target.files, 1);
                          e.target.value = "";
                        }}
                        disabled={uploadingImage}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {/* Inline URL Input for Slot 2 */}
                {activeUrlSlot === 1 ? (
                  <div className="p-3 bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-300 dark:border-neutral-700 rounded-xl space-y-2 mt-3 animate-in fade-in-50 duration-150">
                    <div className="flex items-center justify-between text-[11px] font-medium text-neutral-700 dark:text-neutral-300">
                      <span>Angle 1 Image URL</span>
                      <button
                        type="button"
                        onClick={() => setActiveUrlSlot(null)}
                        className="text-neutral-400 hover:text-neutral-600 cursor-pointer p-0.5"
                      >
                        ✕
                      </button>
                    </div>
                    <input
                      type="url"
                      value={slotUrlInput}
                      onChange={(e) => {
                        setSlotUrlInput(e.target.value);
                        setSlotUrlPreviewError(false);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleApplySlotUrl(1);
                        }
                      }}
                      placeholder="https://..."
                      className="w-full h-8 px-2.5 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                      autoFocus
                    />
                    {slotUrlInput.trim() && (
                      <div className="relative aspect-video w-full rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={slotUrlInput.trim()}
                          alt="Preview"
                          className="w-full h-full object-contain p-1"
                          onError={() => setSlotUrlPreviewError(true)}
                        />
                        {slotUrlPreviewError && (
                          <div className="absolute inset-0 bg-red-950/80 text-white flex items-center justify-center text-[10px] p-2 text-center">
                            Unable to load image. Check the URL.
                          </div>
                        )}
                      </div>
                    )}
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleApplySlotUrl(1)}
                        className="flex-1 h-7 rounded-lg bg-neutral-900 hover:bg-black dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-medium transition cursor-pointer"
                      >
                        Set as Angle 1
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveUrlSlot(null);
                          setSlotUrlInput("");
                        }}
                        className="px-2.5 h-7 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3.5 pt-3 border-t border-neutral-100 dark:border-neutral-800/80 flex flex-col gap-2">
                    {images[1] && (
                      <button
                        type="button"
                        onClick={() => setPrimaryImage(1)}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-lg bg-neutral-50 hover:bg-amber-50 dark:bg-neutral-800 dark:hover:bg-amber-950/40 text-neutral-700 hover:text-amber-700 dark:text-neutral-300 dark:hover:text-amber-300 text-[11px] font-medium transition border border-neutral-200 dark:border-neutral-700 hover:border-amber-300 cursor-pointer"
                      >
                        <Star className="w-3 h-3 text-amber-500" />
                        <span>Promote to Main Cover</span>
                      </button>
                    )}
                    <div className="flex items-center gap-2">
                      <label className="flex-1 cursor-pointer">
                        <span className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-xs font-medium transition shadow-2xs">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{images[1] ? "Replace File" : "Upload File"}</span>
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            if (e.target.files) handleUploadFiles(e.target.files, 1);
                            e.target.value = "";
                          }}
                          disabled={uploadingImage}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => openSlotUrlInput(1)}
                        className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-xs font-medium transition cursor-pointer flex items-center gap-1 shadow-2xs"
                        title="Paste URL for Angle 1"
                      >
                        <LinkIcon className="w-3 h-3 text-neutral-500" />
                        <span>URL</span>
                      </button>
                      {images[1] && (
                        <button
                          type="button"
                          onClick={() => removeImage(1)}
                          className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-red-50 hover:text-red-600 hover:border-red-200 dark:hover:bg-red-950/40 transition text-neutral-400 cursor-pointer"
                          title="Remove Angle 1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* SLOT 3: ANGLE VIEW 2 (PACKAGING & PRESENTATION) */}
              <div
                className={`rounded-2xl border p-4 sm:p-5 flex flex-col justify-between transition-all duration-200 ${
                  images[2]
                    ? "bg-white dark:bg-neutral-900 border-neutral-200 dark:border-neutral-800 ring-1 ring-neutral-200 dark:ring-neutral-800"
                    : "bg-white dark:bg-neutral-900 border-neutral-200/90 dark:border-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-700"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-1.5">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-[11px] font-medium tracking-wide">
                      <span>Angle 2 · Box & Packaging</span>
                    </span>
                    <span className="text-[11px] font-medium text-neutral-400">Slot 3</span>
                  </div>
                  <p className="text-[11px] text-neutral-500 dark:text-neutral-400 mb-3.5 line-clamp-1">
                    Presentation box & collector unboxing view
                  </p>

                  {images[2] ? (
                    <div className="relative aspect-square w-full rounded-xl overflow-hidden border border-neutral-200/80 dark:border-neutral-800 bg-neutral-100/60 dark:bg-neutral-800/60 shadow-inner group">
                      <Image
                        src={optimizeCloudinaryUrl(images[2].url, 640)}
                        alt={images[2].altText || "Angle 2"}
                        fill
                        className="object-contain p-3 transition-transform duration-300 group-hover:scale-102"
                      />
                      <div className="absolute top-2.5 left-2.5 bg-black/75 backdrop-blur-md text-neutral-200 px-2.5 py-0.5 rounded-full text-[10px] font-semibold flex items-center gap-1 border border-white/10 shadow-xs">
                        <span>Angle 2</span>
                      </div>
                    </div>
                  ) : (
                    <label className="cursor-pointer block group">
                      <div className="aspect-square w-full rounded-xl border border-dashed border-neutral-300 dark:border-neutral-700 bg-neutral-50/50 dark:bg-neutral-800/20 group-hover:bg-neutral-100/60 dark:group-hover:bg-neutral-800/40 transition-all flex flex-col items-center justify-center p-5 text-center">
                        <div className="w-10 h-10 rounded-full bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 flex items-center justify-center mb-2.5 shadow-2xs group-hover:scale-105 transition-all">
                          <Upload className="w-4 h-4 text-neutral-500" />
                        </div>
                        <p className="text-xs font-semibold text-neutral-800 dark:text-neutral-200">
                          Upload Packaging Angle
                        </p>
                        <p className="text-[11px] text-neutral-400 mt-0.5">
                          Presentation box or unboxing view
                        </p>
                      </div>
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => {
                          if (e.target.files) handleUploadFiles(e.target.files, 2);
                          e.target.value = "";
                        }}
                        disabled={uploadingImage}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {/* Inline URL Input for Slot 3 */}
                {activeUrlSlot === 2 ? (
                  <div className="p-3 bg-neutral-50 dark:bg-neutral-800/80 border border-neutral-300 dark:border-neutral-700 rounded-xl space-y-2 mt-3 animate-in fade-in-50 duration-150">
                    <div className="flex items-center justify-between text-[11px] font-medium text-neutral-700 dark:text-neutral-300">
                      <span>Angle 2 Image URL</span>
                      <button
                        type="button"
                        onClick={() => setActiveUrlSlot(null)}
                        className="text-neutral-400 hover:text-neutral-600 cursor-pointer p-0.5"
                      >
                        ✕
                      </button>
                    </div>
                    <input
                      type="url"
                      value={slotUrlInput}
                      onChange={(e) => {
                        setSlotUrlInput(e.target.value);
                        setSlotUrlPreviewError(false);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault();
                          handleApplySlotUrl(2);
                        }
                      }}
                      placeholder="https://..."
                      className="w-full h-8 px-2.5 text-xs bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white"
                      autoFocus
                    />
                    {slotUrlInput.trim() && (
                      <div className="relative aspect-video w-full rounded-lg overflow-hidden border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={slotUrlInput.trim()}
                          alt="Preview"
                          className="w-full h-full object-contain p-1"
                          onError={() => setSlotUrlPreviewError(true)}
                        />
                        {slotUrlPreviewError && (
                          <div className="absolute inset-0 bg-red-950/80 text-white flex items-center justify-center text-[10px] p-2 text-center">
                            Unable to load image. Check the URL.
                          </div>
                        )}
                      </div>
                    )}
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => handleApplySlotUrl(2)}
                        className="flex-1 h-7 rounded-lg bg-neutral-900 hover:bg-black dark:bg-white dark:hover:bg-neutral-100 text-white dark:text-neutral-900 text-xs font-medium transition cursor-pointer"
                      >
                        Set as Angle 2
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveUrlSlot(null);
                          setSlotUrlInput("");
                        }}
                        className="px-2.5 h-7 rounded-lg border border-neutral-200 dark:border-neutral-700 text-xs font-medium text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-3.5 pt-3 border-t border-neutral-100 dark:border-neutral-800/80 flex flex-col gap-2">
                    {images[2] && (
                      <button
                        type="button"
                        onClick={() => setPrimaryImage(2)}
                        className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-lg bg-neutral-50 hover:bg-amber-50 dark:bg-neutral-800 dark:hover:bg-amber-950/40 text-neutral-700 hover:text-amber-700 dark:text-neutral-300 dark:hover:text-amber-300 text-[11px] font-medium transition border border-neutral-200 dark:border-neutral-700 hover:border-amber-300 cursor-pointer"
                      >
                        <Star className="w-3 h-3 text-amber-500" />
                        <span>Promote to Main Cover</span>
                      </button>
                    )}
                    <div className="flex items-center gap-2">
                      <label className="flex-1 cursor-pointer">
                        <span className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-xs font-medium transition shadow-2xs">
                          <Upload className="w-3.5 h-3.5" />
                          <span>{images[2] ? "Replace File" : "Upload File"}</span>
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => {
                            if (e.target.files) handleUploadFiles(e.target.files, 2);
                            e.target.value = "";
                          }}
                          disabled={uploadingImage}
                          className="hidden"
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => openSlotUrlInput(2)}
                        className="px-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-800 text-neutral-700 dark:text-neutral-300 text-xs font-medium transition cursor-pointer flex items-center gap-1 shadow-2xs"
                        title="Paste URL for Angle 2"
                      >
                        <LinkIcon className="w-3 h-3 text-neutral-500" />
                        <span>URL</span>
                      </button>
                      {images[2] && (
                        <button
                          type="button"
                          onClick={() => removeImage(2)}
                          className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-red-50 hover:text-red-600 hover:border-red-200 dark:hover:bg-red-950/40 transition text-neutral-400 cursor-pointer"
                          title="Remove Angle 2"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Additional Gallery Photos (Slot 4+) */}
            {images.length > 3 && (
              <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-neutral-700 dark:text-neutral-300">
                    Additional Gallery Angles ({images.length - 3})
                  </h3>
                  <span className="text-[11px] text-neutral-400">
                    Click &ldquo;Set Cover&rdquo; to promote any image to Slot 1 Main Cover
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
                  {images.slice(3).map((img, i) => {
                    const actualIdx = i + 3;
                    return (
                      <div
                        key={actualIdx}
                        className="relative group border border-neutral-200 dark:border-neutral-700 overflow-hidden rounded-xl bg-neutral-100 dark:bg-neutral-800 flex flex-col justify-between"
                      >
                        <div className="relative aspect-square w-full">
                          <Image
                            src={optimizeCloudinaryUrl(img.url, 320)}
                            alt={img.altText || "Extra Angle"}
                            fill
                            className="object-cover"
                          />
                          <span className="absolute top-1.5 left-1.5 bg-black/75 text-white px-1.5 py-0.5 rounded text-[9px] font-bold">
                            Slot {actualIdx + 1}
                          </span>
                        </div>
                        <div className="p-1.5 bg-white dark:bg-neutral-900 border-t border-neutral-200 dark:border-neutral-700 flex items-center justify-between text-[11px]">
                          <button
                            type="button"
                            onClick={() => setPrimaryImage(actualIdx)}
                            className="text-neutral-600 hover:text-amber-600 dark:hover:text-amber-400 text-[10px] font-semibold cursor-pointer"
                            title="Make Default Cover"
                          >
                            Set Cover
                          </button>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => moveImage(actualIdx, "prev")}
                              className="p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
                              title="Move Left"
                            >
                              <ChevronLeft className="w-3 h-3" />
                            </button>
                            {actualIdx < images.length - 1 && (
                              <button
                                type="button"
                                onClick={() => moveImage(actualIdx, "next")}
                                className="p-1 text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
                                title="Move Right"
                              >
                                <ChevronRight className="w-3 h-3" />
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => removeImage(actualIdx)}
                              className="p-1 text-neutral-400 hover:text-red-600 cursor-pointer"
                              title="Delete Photo"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ================= RIGHT COLUMN: SETTINGS & METADATA (4 cols) ================= */}
        <div className="lg:col-span-4 space-y-6">
          {/* Status & Visibility */}
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Publishing Status
            </h3>

            <div>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as "DRAFT" | "ACTIVE" | "ARCHIVED")}
                className="w-full h-11 px-3.5 text-xs bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 cursor-pointer"
              >
                <option value="ACTIVE">Active &mdash; Live in Storefront</option>
                <option value="DRAFT">Draft &mdash; Hidden from Store</option>
                <option value="ARCHIVED">Archived &mdash; Retired</option>
              </select>
              <p className="text-[11px] text-neutral-500 mt-1.5">
                {status === "ACTIVE"
                  ? "Visible immediately on the storefront, shop catalog, and search."
                  : "Hidden from customers and search until set to Active."}
              </p>
            </div>

            <div className="space-y-2 pt-2 border-t border-neutral-100 dark:border-neutral-800">
              <label className="flex items-center gap-2 cursor-pointer text-xs text-neutral-700 dark:text-neutral-300">
                <input
                  type="checkbox"
                  checked={isFeatured}
                  onChange={(e) => setIsFeatured(e.target.checked)}
                  className="w-4 h-4 rounded border-neutral-300 text-neutral-900 focus:ring-0 accent-neutral-900 cursor-pointer"
                />
                <span>Featured on Homepage</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer text-xs text-neutral-700 dark:text-neutral-300">
                <input
                  type="checkbox"
                  checked={isBestseller}
                  onChange={(e) => setIsBestseller(e.target.checked)}
                  className="w-4 h-4 rounded border-neutral-300 text-neutral-900 focus:ring-0 accent-neutral-900 cursor-pointer"
                />
                <span>Mark as Bestseller</span>
              </label>
            </div>
          </div>

          {/* Fragrance Collections & Categories (Fixed & Added) */}
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-xs space-y-4">
            <div>
              <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
                Collections & Categories
              </h3>
              <p className="text-xs text-neutral-500 mt-0.5">
                Assign this fragrance to category collections for storefront navigation.
              </p>
            </div>

            <div className="space-y-2 pt-1 max-h-56 overflow-y-auto pr-1">
              {categories.length === 0 ? (
                <p className="text-xs text-neutral-400 italic">No categories created yet.</p>
              ) : (
                categories.map((cat) => {
                  const isChecked = selectedCategoryIds.includes(cat.id);
                  return (
                    <label
                      key={cat.id}
                      className={`flex items-center gap-2.5 p-2 rounded-lg border transition cursor-pointer text-xs ${
                        isChecked
                          ? "border-neutral-900 bg-neutral-50 dark:border-white dark:bg-neutral-800/60 font-semibold text-neutral-900 dark:text-white"
                          : "border-neutral-200 dark:border-neutral-800 text-neutral-600 dark:text-neutral-400 hover:border-neutral-300"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedCategoryIds((prev) => [...prev, cat.id]);
                          } else {
                            setSelectedCategoryIds((prev) => prev.filter((id) => id !== cat.id));
                          }
                        }}
                        className="w-4 h-4 rounded border-neutral-300 text-neutral-900 focus:ring-0 accent-neutral-900 cursor-pointer"
                      />
                      <span>{cat.name}</span>
                    </label>
                  );
                })
              )}
            </div>
          </div>

          {/* Classification & Maison */}
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              Classification
            </h3>

            <div>
              <label className="block text-xs font-medium text-neutral-500 mb-1">
                Gender Category
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as "UNISEX" | "MEN" | "WOMEN")}
                className="w-full h-11 px-3.5 text-xs bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-900 cursor-pointer"
              >
                <option value="UNISEX">Unisex</option>
                <option value="MEN">Men</option>
                <option value="WOMEN">Women</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-500 mb-1">
                Brand / Maison
              </label>
              <input
                type="text"
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                placeholder="Ameer Perfumes"
                className="w-full h-11 px-3.5 text-xs bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none"
              />
            </div>
          </div>

          {/* Search Engine Optimization (SEO) */}
          <div className="bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-2xl p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-semibold text-neutral-900 dark:text-neutral-100">
              SEO Settings
            </h3>

            <div>
              <label className="block text-xs font-medium text-neutral-500 mb-1">
                Meta Title
              </label>
              <input
                type="text"
                value={seoTitle}
                onChange={(e) => setSeoTitle(e.target.value)}
                placeholder="Imperial Oud Royale | Ameer Perfumes"
                className="w-full h-11 px-3.5 text-xs bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-500 mb-1">
                Meta Description
              </label>
              <textarea
                rows={3}
                value={seoDescription}
                onChange={(e) => setSeoDescription(e.target.value)}
                placeholder="Discover pure luxury extrait with authentic Cambodian oud..."
                className="w-full p-3 text-xs bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-lg text-neutral-900 dark:text-neutral-100 focus:outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Sticky Bottom Bar */}
      <div className="fixed bottom-0 inset-x-0 bg-white/95 dark:bg-neutral-900/95 backdrop-blur-md border-t border-neutral-200 dark:border-neutral-800 p-4 z-30 shadow-lg">
        <div className="max-w-7xl mx-auto flex items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => router.push("/admin/products")}
              disabled={saving || deleting}
              className="px-5 py-2.5 rounded-full border border-neutral-300 dark:border-neutral-700 text-xs font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition cursor-pointer"
            >
              Cancel
            </button>

            {isEditing && initialData?.id && (
              <button
                type="button"
                onClick={handleDeletePermanently}
                disabled={saving || deleting}
                className="px-4 py-2.5 rounded-full border border-red-200 dark:border-red-900/60 text-xs font-medium text-red-600 hover:bg-red-50 dark:hover:bg-red-950/40 transition cursor-pointer flex items-center gap-1.5 disabled:opacity-50"
              >
                {deleting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                <span>Delete Permanently</span>
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={saving || deleting}
            className="h-11 px-8 rounded-full bg-neutral-900 hover:bg-black text-white dark:bg-white dark:text-black dark:hover:bg-neutral-100 text-xs font-semibold flex items-center gap-2 transition cursor-pointer shadow-xs disabled:opacity-60"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving perfume...</span>
              </>
            ) : isEditing ? (
              <span>Update Perfume</span>
            ) : status === "DRAFT" ? (
              <span>Save as Draft</span>
            ) : status === "ARCHIVED" ? (
              <span>Save as Archived</span>
            ) : (
              <span>Publish Perfume</span>
            )}
          </button>
        </div>
      </div>
    </form>
  );
}
