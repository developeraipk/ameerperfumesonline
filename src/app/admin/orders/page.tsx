import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ShoppingBag } from "lucide-react";

export default function AdminOrdersPlaceholderPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-medium tracking-tight text-foreground">
          Order Operations & Fulfillment
        </h1>
        <p className="text-xs text-muted-foreground uppercase tracking-wider mt-0.5">
          Order management, tracking updates, packing slips, and COD reconciliation
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm uppercase tracking-wider font-semibold text-foreground flex items-center gap-2">
            <ShoppingBag className="w-4 h-4 text-gold" />
            Phase 6 & 7 Module
          </CardTitle>
        </CardHeader>
        <CardContent className="text-xs text-muted-foreground space-y-2">
          <p>
            Order fulfillment operations, status tracking transitions (PENDING &rarr; CONFIRMED &rarr; PROCESSING &rarr; SHIPPED &rarr; DELIVERED), invoice and packing slip generation, and payment verification will be activated in Phase 6 (Checkout) and Phase 7 (Admin Operations).
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
