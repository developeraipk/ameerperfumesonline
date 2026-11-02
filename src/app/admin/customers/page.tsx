import { AdminService } from "@/services/admin-service";
import { CustomerListTable } from "@/components/admin/customer-list-table";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  const result = await AdminService.getAdminCustomers({ limit: 100 });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-2xl font-medium tracking-tight text-foreground">
          Customer Registry & Lifetime Value
        </h1>
        <p className="text-xs text-muted-foreground uppercase tracking-wider mt-0.5">
          Patron profiles, commission frequency, lifetime expenditures, and saved destinations
        </p>
      </div>

      <CustomerListTable initialCustomers={result.customers} />
    </div>
  );
}
