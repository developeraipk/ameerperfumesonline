"use client";

import Link from "next/link";
import Image from "next/image";
import { X, Plus, Minus, ShoppingBag, ArrowRight } from "lucide-react";
import { useUiStore } from "@/stores/ui-store";
import { useCartStore } from "@/stores/cart-store";
import { formatPKR } from "@/lib/format";
import { Button } from "@/components/ui/button";

export function CartDrawer() {
  const { isCartOpen, closeCart } = useUiStore();
  const { items, updateQuantity, removeItem, getSubtotal, getTotalItems } = useCartStore();

  const subtotal = getSubtotal();
  const totalItems = getTotalItems();
  const freeShippingThreshold = 5000;
  const progressToFreeShipping = Math.min(100, (subtotal / freeShippingThreshold) * 100);
  const remainingForFreeShipping = Math.max(0, freeShippingThreshold - subtotal);

  if (!isCartOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-xs transition-opacity duration-300"
        onClick={closeCart}
      />

      <div className="fixed inset-y-0 right-0 flex max-w-full pl-10">
        <div className="w-screen max-w-md bg-surface border-l border-border flex flex-col shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-border">
            <div className="flex items-center gap-2">
              <ShoppingBag className="h-4 w-4 text-gold" />
              <h2 className="font-serif text-lg tracking-wider text-foreground">
                Fragrance Bag ({totalItems})
              </h2>
            </div>
            <button
              onClick={closeCart}
              className="text-muted hover:text-foreground p-1 transition-colors"
              aria-label="Close bag"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Free Shipping Progress */}
          <div className="bg-surface-warm/60 px-6 py-3 border-b border-border text-xs">
            {subtotal >= freeShippingThreshold ? (
              <p className="text-gold-dark font-medium">
                ✨ You have unlocked <span className="underline">Free Nationwide Shipping</span>!
              </p>
            ) : (
              <p className="text-muted">
                Add <span className="font-semibold text-foreground">{formatPKR(remainingForFreeShipping)}</span> more for Free Delivery across Pakistan.
              </p>
            )}
            <div className="w-full bg-border h-1.5 mt-2 rounded-full overflow-hidden">
              <div
                className="bg-gold h-full transition-all duration-300"
                style={{ width: `${progressToFreeShipping}%` }}
              />
            </div>
          </div>

          {/* Items List */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {items.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-center py-12">
                <div className="h-14 w-14 rounded-full border border-border flex items-center justify-center text-muted mb-4">
                  <ShoppingBag className="h-6 w-6 stroke-1 text-gold" />
                </div>
                <h3 className="font-serif text-base tracking-wide text-foreground">
                  Your bag is empty
                </h3>
                <p className="text-xs text-muted max-w-xs mt-1 leading-relaxed">
                  Discover our artisanal collection of Extrait de Parfum and handcrafted essences.
                </p>
                <Button
                  onClick={closeCart}
                  asChild
                  className="mt-6"
                >
                  <Link href="/shop">Explore Fragrances</Link>
                </Button>
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item.variantId}
                  className="flex gap-4 pb-6 border-b border-border/60 last:border-0"
                >
                  <div className="relative h-20 w-20 bg-surface-warm shrink-0 border border-border overflow-hidden">
                    {item.image ? (
                      <Image
                        src={item.image}
                        alt={item.name}
                        fill
                        className="object-cover"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-xs text-muted">
                        No image
                      </div>
                    )}
                  </div>

                  <div className="flex-1 flex flex-col justify-between">
                    <div>
                      <div className="flex items-start justify-between">
                        <h4 className="text-sm font-medium tracking-wide text-foreground">
                          {item.name}
                        </h4>
                        <button
                          onClick={() => removeItem(item.variantId)}
                          className="text-xs text-muted hover:text-destructive transition-colors ml-2"
                        >
                          Remove
                        </button>
                      </div>
                      <div className="text-[11px] text-muted tracking-wider mt-0.5">
                        Size: {item.size} • SKU: {item.sku}
                      </div>
                    </div>

                    <div className="flex items-center justify-between mt-3">
                      <div className="inline-flex items-center border border-border">
                        <button
                          onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                          className="p-1 hover:bg-surface-warm text-muted hover:text-foreground transition-colors"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="h-3 w-3" />
                        </button>
                        <span className="px-2.5 text-xs font-medium text-foreground">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                          className="p-1 hover:bg-surface-warm text-muted hover:text-foreground transition-colors"
                          disabled={item.quantity >= item.maxStock}
                          aria-label="Increase quantity"
                        >
                          <Plus className="h-3 w-3" />
                        </button>
                      </div>
                      <span className="text-xs font-semibold tracking-wider text-foreground">
                        {formatPKR(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Footer Subtotal & Checkout */}
          {items.length > 0 && (
            <div className="border-t border-border p-6 bg-surface-warm/30 space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted tracking-wider text-xs uppercase">Estimated Subtotal</span>
                <span className="font-serif text-lg font-normal text-foreground">
                  {formatPKR(subtotal)}
                </span>
              </div>
              <p className="text-[11px] text-muted leading-tight">
                Taxes, coupons, and delivery calculation finalized during secure checkout.
              </p>

              <div className="flex flex-col gap-2 pt-2">
                <Button
                  onClick={closeCart}
                  asChild
                  className="w-full h-12 flex items-center justify-center gap-2"
                >
                  <Link href="/checkout">
                    <span>Proceed to Checkout</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button
                  onClick={closeCart}
                  variant="outline"
                  asChild
                  className="w-full text-xs"
                >
                  <Link href="/cart">View Shopping Bag</Link>
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
