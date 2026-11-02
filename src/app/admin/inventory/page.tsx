import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Boxes } from "lucide-react";

export default function AdminInventoryPlaceholderPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-medium tracking-tight text-foreground">
          Inventory Movements & Audits
        </h1>
        <p className="text-xs text-muted-foreground uppercase tracking-wider mt-0.5">
          Real-time stock logs, low stock alerts, and manual inventory adjustments
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-sm uppercase tracking-wider font-semibold text-foreground flex items-center gap-2">
            <Boxes className="w-4 h-4 text-gold" />
            Phase 7 Inventory Ledger
          </CardTitle>
        </CardHeader>
        <CardContent className="text-xs text-muted-foreground space-y-2">
          <p>
            Detailed stock movement tracking (OPENING, SALE, RESTOCK, ADJUSTMENT, RETURN), warehouse batch notes, and inventory audit logs will be expanded in Phase 7.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
