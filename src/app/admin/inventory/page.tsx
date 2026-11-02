import { AdminService } from "@/services/admin-service";
import { InventoryManager } from "@/components/admin/inventory-manager";

export const dynamic = "force-dynamic";

export default async function AdminInventoryPage() {
  const [variants, movements] = await Promise.all([
    AdminService.getInventoryVariants(),
    AdminService.getInventoryMovements(100),
  ]);

  const formattedVariants = variants.map((v) => ({
    id: v.id,
    sku: v.sku,
    size: v.size,
    price: Number(v.price),
    stockQuantity: v.stockQuantity,
    isAvailable: v.isAvailable,
    product: v.product,
  }));

  const formattedMovements = movements.map((m) => ({
    id: m.id,
    type: m.type,
    quantityChange: m.quantityChange,
    quantityAfter: m.quantityAfter,
    referenceId: m.referenceId,
    reason: m.reason,
    createdAt: m.createdAt,
    variant: m.variant,
    performedBy: m.performedBy,
  }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-medium tracking-tight text-foreground">
          Inventory Control & Audit Ledger
        </h1>
        <p className="text-xs text-muted-foreground uppercase tracking-wider mt-0.5">
          Real-time variant stock balances, low-stock threshold warnings, and manual audit adjustments
        </p>
      </div>

      <InventoryManager
        initialVariants={formattedVariants}
        initialMovements={formattedMovements}
      />
    </div>
  );
}
