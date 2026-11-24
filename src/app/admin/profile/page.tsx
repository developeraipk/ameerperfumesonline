import { assertAdminPageAccess } from "@/lib/auth-utils";
import { prisma } from "@/lib/prisma";
import { AdminProfileManager } from "@/components/admin/admin-profile-manager";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { notFound } from "next/navigation";
import { UserCheck } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminProfilePage() {
  const staff = await assertAdminPageAccess([
    "SUPER_ADMIN",
    "ADMIN",
    "ORDER_ADMIN",
    "MANAGER",
    "STAFF",
  ]);

  const user = await prisma.user.findUnique({
    where: { id: staff.id },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      createdAt: true,
    },
  });

  if (!user) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="My Profile & Security"
        description="Manage your personal admin information, login email, and security password."
        icon={UserCheck}
      />
      <AdminProfileManager initialUser={user} />
    </div>
  );
}
