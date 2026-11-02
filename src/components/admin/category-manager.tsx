"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";
import { Plus, Layers, Loader2, Sparkles } from "lucide-react";

interface CategoryWithCount {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  displayOrder: number;
  isActive: boolean;
  _count: {
    products: number;
  };
}

interface CategoryManagerProps {
  initialCategories: CategoryWithCount[];
}

export function CategoryManager({ initialCategories }: CategoryManagerProps) {
  const router = useRouter();
  const [categories, setCategories] = useState<CategoryWithCount[]>(initialCategories);

  // New Category State
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [displayOrder, setDisplayOrder] = useState(0);
  const [isActive, setIsActive] = useState(true);

  const [isCreating, setIsCreating] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);

  const handleGenerateSlug = () => {
    const generated = name
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-");
    setSlug(generated);
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !slug.trim()) {
      toast.error("Name and slug are required.");
      return;
    }

    try {
      setIsCreating(true);
      const res = await fetch("/api/admin/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          slug: slug.trim(),
          description: description.trim() || null,
          displayOrder: Number(displayOrder),
          isActive,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error?.message || "Failed to create category");
      }

      toast.success(`Category "${name}" created successfully.`);
      setCategories((prev) => [
        ...prev,
        {
          ...data.data.category,
          _count: { products: 0 },
        },
      ]);

      // Reset
      setName("");
      setSlug("");
      setDescription("");
      setDisplayOrder(0);
      setIsActive(true);
      setShowCreateForm(false);
      router.refresh();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to create category";
      toast.error(msg);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-serif text-xl font-medium text-foreground">
            Categories & Olfactory Collections
          </h2>
          <p className="text-xs uppercase tracking-wider text-muted-foreground mt-0.5">
            Organize fragrances into searchable departments and signature families
          </p>
        </div>

        <Button
          variant="gold"
          size="sm"
          onClick={() => setShowCreateForm((prev) => !prev)}
          className="gap-2"
        >
          <Plus className="w-4 h-4" />
          {showCreateForm ? "Close Form" : "New Category"}
        </Button>
      </div>

      {/* Creation Card */}
      {showCreateForm && (
        <Card className="border-gold/40 shadow-sm animate-in fade-in duration-200">
          <CardHeader>
            <CardTitle className="text-sm font-semibold uppercase tracking-wider text-foreground">
              Add New Fragrance Category
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1.5 font-medium">
                    Category Name *
                  </label>
                  <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Attars & Pure Oils"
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
                    placeholder="e.g. attars-and-pure-oils"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1.5 font-medium">
                  Description
                </label>
                <Textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Brief description for catalog headers..."
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs uppercase tracking-wider text-muted-foreground mb-1.5 font-medium">
                    Display Order (Priority)
                  </label>
                  <Input
                    type="number"
                    value={displayOrder}
                    onChange={(e) => setDisplayOrder(parseInt(e.target.value, 10) || 0)}
                    className="h-10 text-xs"
                  />
                </div>

                <div className="flex items-center pt-6">
                  <label className="flex items-center gap-2 cursor-pointer text-xs uppercase tracking-wider">
                    <input
                      type="checkbox"
                      checked={isActive}
                      onChange={(e) => setIsActive(e.target.checked)}
                      className="w-4 h-4 accent-gold"
                    />
                    <span>Active in Store Navigation</span>
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowCreateForm(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" variant="gold" size="sm" disabled={isCreating} className="gap-2">
                  {isCreating ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    "Create Category"
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Categories Table */}
      <div className="bg-background border border-border rounded-sm overflow-hidden shadow-xs">
        <table className="w-full text-left text-xs">
          <thead className="bg-surface-warm border-b border-border uppercase tracking-widest text-[10px] text-muted-foreground font-semibold">
            <tr>
              <th className="py-3 px-4">Category</th>
              <th className="py-3 px-4">Slug</th>
              <th className="py-3 px-4">Products</th>
              <th className="py-3 px-4">Display Order</th>
              <th className="py-3 px-4 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {categories.map((c) => (
              <tr key={c.id} className="hover:bg-surface-warm/40 transition-colors">
                <td className="py-3 px-4">
                  <div className="flex items-center gap-2.5">
                    <Layers className="w-4 h-4 text-gold shrink-0" />
                    <div>
                      <span className="font-serif font-medium text-foreground text-sm block">
                        {c.name}
                      </span>
                      {c.description && (
                        <span className="text-[11px] text-muted-foreground block line-clamp-1">
                          {c.description}
                        </span>
                      )}
                    </div>
                  </div>
                </td>
                <td className="py-3 px-4 font-mono text-[11px] text-muted-foreground">
                  /{c.slug}
                </td>
                <td className="py-3 px-4 font-medium text-foreground">
                  {c._count.products} perfume{c._count.products !== 1 ? "s" : ""}
                </td>
                <td className="py-3 px-4 text-muted-foreground font-mono">{c.displayOrder}</td>
                <td className="py-3 px-4 text-right">
                  {c.isActive ? (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold tracking-wider uppercase bg-emerald-500/10 text-emerald-600 border border-emerald-500/20">
                      Active
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-semibold tracking-wider uppercase bg-zinc-500/10 text-zinc-600 border border-zinc-500/20">
                      Inactive
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
