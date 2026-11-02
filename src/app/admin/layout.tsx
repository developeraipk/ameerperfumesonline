import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { AdminHeader } from "@/components/admin/admin-header";
import { Role } from "@prisma/client";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/admin");
  }

  // Database verification of role
  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });

  if (!dbUser || !dbUser.isActive) {
    redirect("/login?error=InactiveAccount");
  }

  const staffRoles: Role[] = ["STAFF", "MANAGER", "ADMIN"];
  if (!staffRoles.includes(dbUser.role)) {
    redirect("/?error=UnauthorizedAdminAccess");
  }

  return (
    <div className="flex min-h-screen bg-surface-warm/40">
      <AdminSidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <AdminHeader user={dbUser} />
        <main className="flex-1 p-6 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
