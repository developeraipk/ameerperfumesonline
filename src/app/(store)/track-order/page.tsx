"use client";

import { useState } from "react";
import { Search, Package, CheckCircle2, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";

export default function TrackOrderPage() {
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [searched, setSearched] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderNumber && !phone) {
      toast.error("Please enter either an Order Number or Mobile Number.");
      return;
    }

    setLoading(true);
    setTimeout(() => {
      setSearched(true);
      setLoading(false);
    }, 700);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-16 md:py-24">
      <div className="text-center max-w-xl mx-auto mb-12">
        <span className="text-[10px] uppercase tracking-[0.3em] text-gold-dark font-medium block mb-2">
          Courier Intelligence
        </span>
        <h1 className="font-serif text-3xl sm:text-4xl font-light text-foreground">
          Track Your Order
        </h1>
        <p className="mt-2 text-xs text-muted leading-relaxed">
          Monitor real-time fulfillment and nationwide express courier updates for your Ameer Perfumes consignment.
        </p>
      </div>

      <div className="bg-surface border border-border p-8 sm:p-10 max-w-xl mx-auto">
        <form onSubmit={handleTrack} className="space-y-4">
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1.5">
              Order Number
            </label>
            <input
              type="text"
              value={orderNumber}
              onChange={(e) => setOrderNumber(e.target.value)}
              placeholder="e.g. AP-202611-0001"
              className="w-full bg-background border border-border px-4 py-2.5 text-xs text-foreground focus:border-gold focus:outline-none transition-colors"
            />
          </div>

          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-muted-foreground mb-1.5">
              Or Pakistani Mobile Number
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="03001234567"
              className="w-full bg-background border border-border px-4 py-2.5 text-xs text-foreground focus:border-gold focus:outline-none transition-colors"
            />
          </div>

          <Button type="submit" disabled={loading} className="w-full h-12 flex items-center justify-center gap-2 mt-4">
            <Search className="h-4 w-4" />
            <span>{loading ? "Locating Consignment..." : "Track Consignment"}</span>
          </Button>
        </form>

        {searched && (
          <div className="mt-10 pt-8 border-t border-border space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-gold-dark font-medium">
                  Consignment Status
                </span>
                <h3 className="font-serif text-lg text-foreground">
                  Order {orderNumber || "AP-SAMPLE-2026"}
                </h3>
              </div>
              <span className="px-3 py-1 bg-gold/10 border border-gold/30 text-gold-dark text-xs uppercase tracking-wider font-semibold">
                In Transit
              </span>
            </div>

            {/* Stepper */}
            <div className="space-y-4 pt-2">
              <div className="flex items-start gap-4">
                <CheckCircle2 className="h-5 w-5 text-success shrink-0" />
                <div>
                  <h4 className="text-xs font-medium text-foreground">Order Confirmed & Macerated</h4>
                  <p className="text-[11px] text-muted">Inspection and serial verification completed in warehouse.</p>
                </div>
              </div>

              <div className="flex items-start gap-4">
                <Truck className="h-5 w-5 text-gold shrink-0" />
                <div>
                  <h4 className="text-xs font-medium text-foreground">Dispatched via Express Courier</h4>
                  <p className="text-[11px] text-muted">Handed over for regional dispatch. Expected delivery within 24-48 hours.</p>
                </div>
              </div>

              <div className="flex items-start gap-4 opacity-50">
                <Package className="h-5 w-5 text-muted shrink-0" />
                <div>
                  <h4 className="text-xs font-medium text-foreground">Out for Delivery</h4>
                  <p className="text-[11px] text-muted">Rider will contact for Cash on Delivery collection.</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
