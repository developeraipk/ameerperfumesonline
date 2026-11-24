import { AdminService } from "@/services/admin-service";
import { assertAdminPageAccess } from "@/lib/auth-utils";
import { CustomerListTable } from "@/components/admin/customer-list-table";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { Users } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  await assertAdminPageAccess();

  const result = await AdminService.getAdminCustomers({ limit: 100 });

  const formattedCustomers = result.customers.map((c) => ({
    ...c,
    createdAt: c.createdAt instanceof Date ? c.createdAt.toISOString() : String(c.createdAt),
  }));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Customers"
        description="View registered customer accounts, order history, and lifetime spend."
        icon={Users}
      />
      <CustomerListTable initialCustomers={formattedCustomers} />
    </div>
  );
}
