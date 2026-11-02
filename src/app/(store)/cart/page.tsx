"use client";

import Link from "next/link";
import Image from "next/image";
import { useCartStore } from "@/stores/cart-store";
import { formatPKR } from "@/lib/format";
import { Button } from "@/components/ui/button";
import { ShoppingBag, Plus, Minus, ArrowRight, ShieldCheck, Truck } from "lucide-react";
import { useSyncExternalStore } from "react";

function useIsMounted() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
}

export default function CartPage() {
  const { items, updateQuantity, removeItem, getSubtotal } = useCartStore();
  const isMounted = useIsMounted();

  if (!isMounted) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-24 text-center">
        <p className="text-xs text-muted uppercase tracking-widest">Loading Bag...</p>
      </div>
    );
  }

  const subtotal = getSubtotal();
  const freeShippingThreshold = 5000;
  const isFreeShipping = subtotal >= freeShippingThreshold;
  const remainingForFree = Math.max(0, freeShippingThreshold - subtotal);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
      <div className="text-center max-w-xl mx-auto mb-12">
        <span className="text-[10px] uppercase tracking-[0.3em] text-gold-dark font-medium block mb-1">
          Review Selection
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-light text-foreground">
          Your Fragrance Bag
        </h1>
      </div>

      {items.length === 0 ? (
        <div className="border border-border bg-surface p-16 text-center max-w-md mx-auto">
          <div className="h-16 w-16 rounded-full border border-border flex items-center justify-center text-muted mx-auto mb-4">
            <ShoppingBag className="h-8 w-8 stroke-1 text-gold" />
          </div>
          <h2 className="font-serif text-xl font-light text-foreground">Your bag is empty</h2>
          <p className="text-xs text-muted mt-2 leading-relaxed">
            Discover our collection of artisanal Extrait de Parfum and handcrafted essences.
          </p>
          <Button asChild className="mt-6">
            <Link href="/shop">Explore Fragrance Catalog</Link>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 items-start">
          {/* Items Table */}
          <div className="lg:col-span-2 space-y-6">
            <div className="border border-border bg-surface divide-y divide-border">
              {items.map((item) => (
                <div key={item.variantId} className="p-6 flex flex-col sm:flex-row gap-6 items-start sm:items-center justify-between">
                  <div className="flex gap-4 items-center">
                    <div className="relative h-20 w-20 bg-surface-warm border border-border overflow-hidden shrink-0">
                      {item.image ? (
                        <Image src={item.image} alt={item.name} fill className="object-cover" />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-xs text-muted">Flacon</div>
                      )}
                    </div>
                    <div>
                      <h3 className="font-serif text-lg font-light text-foreground">{item.name}</h3>
                      <p className="text-xs text-muted tracking-wider mt-0.5">Size: {item.size} • SKU: {item.sku}</p>
                      <p className="text-xs text-foreground font-medium mt-1">{formatPKR(item.price)} each</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between w-full sm:w-auto gap-6">
                    <div className="inline-flex items-center border border-border h-10 bg-background">
                      <button
                        onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                        className="px-3 h-full hover:bg-surface-warm text-muted hover:text-foreground transition-colors"
                        aria-label="Decrease quantity"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="w-8 text-center text-xs font-medium text-foreground">{item.quantity}</span>
                      <button
                        onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                        disabled={item.quantity >= item.maxStock}
                        className="px-3 h-full hover:bg-surface-warm text-muted hover:text-foreground transition-colors disabled:opacity-30"
                        aria-label="Increase quantity"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>

                    <div className="text-right">
                      <p className="font-serif text-base font-normal text-foreground">
                        {formatPKR(item.price * item.quantity)}
                      </p>
                      <button
                        onClick={() => removeItem(item.variantId)}
                        className="text-[11px] text-muted hover:text-destructive underline transition-colors mt-0.5"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-between items-center text-xs">
              <Link href="/shop" className="text-muted hover:text-gold-dark underline underline-offset-4">
                ← Continue Browsing Fragrances
              </Link>
            </div>
          </div>

          {/* Summary Column */}
          <div className="border border-border bg-surface p-6 sm:p-8 space-y-6">
            <h2 className="font-serif text-xl font-light text-foreground border-b border-border pb-4">
              Order Summary
            </h2>

            <div className="space-y-3 text-xs">
              <div className="flex justify-between">
                <span className="text-muted">Subtotal</span>
                <span className="font-medium text-foreground">{formatPKR(subtotal)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Nationwide Delivery</span>
                <span className="font-medium text-foreground">
                  {isFreeShipping ? <span className="text-success">Complimentary</span> : "Calculated at checkout"}
                </span>
              </div>
              {!isFreeShipping && (
                <p className="text-[11px] text-gold-dark pt-1">
                  Add {formatPKR(remainingForFree)} more to qualify for Free Nationwide Shipping.
                </p>
              )}
            </div>

            <div className="pt-4 border-t border-border flex justify-between items-baseline">
              <span className="text-sm font-medium uppercase tracking-wider text-foreground">Total</span>
              <span className="font-serif text-2xl font-light text-foreground">{formatPKR(subtotal)}</span>
            </div>

            <Button asChild className="w-full h-12 flex items-center justify-center gap-2">
              <Link href="/checkout">
                <span>Proceed to Checkout</span>
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>

            <div className="pt-4 border-t border-border/60 space-y-2 text-[11px] text-muted">
              <div className="flex items-center gap-2">
                <Truck className="h-3.5 w-3.5 text-gold" />
                <span>Cash on Delivery (COD) available across Pakistan.</span>
              </div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-3.5 w-3.5 text-gold" />
                <span>Secure payment verification and order tracking.</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
