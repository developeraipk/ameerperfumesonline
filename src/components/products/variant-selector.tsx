"use client";

import { useState } from "react";
import { useCartStore } from "@/stores/cart-store";
import { useUiStore } from "@/stores/ui-store";
import { formatPKR } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { ShoppingBag, Heart, ShieldCheck, Truck, RefreshCw, Plus, Minus } from "lucide-react";

export interface VariantData {
  id: string;
  sku: string;
  size: string;
  price: number | string | { toString(): string };
  compareAtPrice?: number | string | { toString(): string } | null;
  stockQuantity: number;
  isAvailable: boolean;
}

interface VariantSelectorProps {
  productId: string;
  productName: string;
  productImage?: string;
  variants: VariantData[];
}

export function VariantSelector({
  productId,
  productName,
  productImage,
  variants,
}: VariantSelectorProps) {
  const [selectedVariantId, setSelectedVariantId] = useState<string>(
    variants[0]?.id || ""
  );
  const [quantity, setQuantity] = useState(1);
  const [isWishlisted, setIsWishlisted] = useState(false);

  const addItem = useCartStore((state) => state.addItem);
  const openCart = useUiStore((state) => state.openCart);

  const selectedVariant =
    variants.find((v) => v.id === selectedVariantId) || variants[0];

  if (!selectedVariant) return null;

  const currentPrice = Number(selectedVariant.price.toString());
  const compareAt = selectedVariant.compareAtPrice
    ? Number(selectedVariant.compareAtPrice.toString())
    : null;
  const inStock = selectedVariant.stockQuantity > 0 && selectedVariant.isAvailable;
  const isLowStock = inStock && selectedVariant.stockQuantity <= 10;

  const handleAddToCart = () => {
    if (!inStock) {
      toast.error("This size is currently sold out.");
      return;
    }

    addItem(
      {
        variantId: selectedVariant.id,
        productId,
        name: productName,
        size: selectedVariant.size,
        sku: selectedVariant.sku,
        price: currentPrice,
        image: productImage,
        maxStock: selectedVariant.stockQuantity,
      },
      quantity
    );

    toast.success(`Added ${productName} (${selectedVariant.size}) to your bag.`);
    openCart();
  };

  const handleToggleWishlist = () => {
    setIsWishlisted(!isWishlisted);
    toast.info(
      isWishlisted
        ? `Removed ${productName} from your wishlist.`
        : `Saved ${productName} to your wishlist.`
    );
  };

  return (
    <div className="space-y-6">
      {/* Price Display */}
      <div className="flex items-baseline gap-3">
        <span className="font-serif text-3xl font-light text-foreground">
          {formatPKR(currentPrice)}
        </span>
        {compareAt && compareAt > currentPrice && (
          <span className="text-base text-muted line-through font-light">
            {formatPKR(compareAt)}
          </span>
        )}
        <span className="text-xs text-muted tracking-wider uppercase">
          Tax Included • Primary PKR
        </span>
      </div>

      {/* Size Options */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <label className="text-xs font-medium uppercase tracking-[0.2em] text-foreground">
            Select Size Flacon
          </label>
          <span className="text-xs text-muted tracking-wider">
            Selected: <strong className="text-foreground">{selectedVariant.size}</strong>
          </span>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {variants.map((v) => {
            const isSelected = v.id === selectedVariant.id;
            const available = v.stockQuantity > 0 && v.isAvailable;
            return (
              <button
                key={v.id}
                onClick={() => {
                  setSelectedVariantId(v.id);
                  setQuantity(1);
                }}
                disabled={!available}
                className={`py-3 px-4 border text-center transition-all ${
                  isSelected
                    ? "border-gold bg-gold/5 text-foreground ring-1 ring-gold"
                    : available
                    ? "border-border bg-surface hover:border-gold/50 text-foreground"
                    : "border-border/40 bg-muted/10 text-muted cursor-not-allowed line-through"
                }`}
              >
                <div className="text-xs uppercase tracking-widest font-medium">
                  {v.size}
                </div>
                <div className="text-[11px] text-muted mt-1">
                  {formatPKR(Number(v.price.toString()))}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Stock Status Indicator */}
      <div className="text-xs flex items-center gap-2">
        {inStock ? (
          <>
            <span className="h-2 w-2 rounded-full bg-success inline-block" />
            {isLowStock ? (
              <span className="text-warning font-medium">
                Rare Reserve: Only {selectedVariant.stockQuantity} flacons remaining
              </span>
            ) : (
              <span className="text-muted">
                Available in stock • Ready for dispatch across Pakistan
              </span>
            )}
          </>
        ) : (
          <>
            <span className="h-2 w-2 rounded-full bg-destructive inline-block" />
            <span className="text-destructive font-medium">Currently Out of Stock</span>
          </>
        )}
      </div>

      {/* Quantity & CTA */}
      <div className="pt-2 space-y-3">
        <div className="flex items-center gap-4">
          {/* Quantity Selector */}
          <div className="inline-flex items-center border border-border h-12 bg-surface">
            <button
              onClick={() => setQuantity(Math.max(1, quantity - 1))}
              disabled={quantity <= 1 || !inStock}
              className="px-3.5 h-full hover:bg-surface-warm text-muted hover:text-foreground transition-colors disabled:opacity-30"
              aria-label="Decrease quantity"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <span className="w-10 text-center text-sm font-medium text-foreground">
              {quantity}
            </span>
            <button
              onClick={() => setQuantity(Math.min(selectedVariant.stockQuantity, quantity + 1))}
              disabled={quantity >= selectedVariant.stockQuantity || !inStock}
              className="px-3.5 h-full hover:bg-surface-warm text-muted hover:text-foreground transition-colors disabled:opacity-30"
              aria-label="Increase quantity"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Add to Bag Button */}
          <Button
            onClick={handleAddToCart}
            disabled={!inStock}
            className="flex-1 h-12 flex items-center justify-center gap-2"
          >
            <ShoppingBag className="h-4 w-4" />
            <span>{inStock ? "Add to Fragrance Bag" : "Sold Out"}</span>
          </Button>

          {/* Wishlist Button */}
          <button
            onClick={handleToggleWishlist}
            className={`h-12 w-12 border flex items-center justify-center transition-colors ${
              isWishlisted
                ? "border-destructive text-destructive bg-destructive/5"
                : "border-border text-foreground hover:border-gold hover:text-gold-dark"
            }`}
            aria-label="Save to wishlist"
          >
            <Heart className={`h-4 w-4 ${isWishlisted ? "fill-current" : ""}`} />
          </button>
        </div>
      </div>

      {/* Luxury Trust Indicators */}
      <div className="pt-6 border-t border-border/70 grid grid-cols-1 gap-3.5 text-xs text-muted font-light">
        <div className="flex items-center gap-3">
          <Truck className="h-4 w-4 text-gold shrink-0" />
          <span>Complimentary nationwide delivery on orders over Rs. 5,000.</span>
        </div>
        <div className="flex items-center gap-3">
          <ShieldCheck className="h-4 w-4 text-gold shrink-0" />
          <span>Guaranteed 100% authentic artisanal Extrait formulation.</span>
        </div>
        <div className="flex items-center gap-3">
          <RefreshCw className="h-4 w-4 text-gold shrink-0" />
          <span>Cash on Delivery (COD) & safe payment verification across Pakistan.</span>
        </div>
      </div>
    </div>
  );
}
