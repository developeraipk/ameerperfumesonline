import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { AdminSidebar } from "@/components/admin/admin-sidebar";
import { AdminHeader } from "@/components/admin/admin-header";
import { TeamPinProvider } from "@/components/admin/team-pin-provider";
import {
  getClientIpFromHeaders,
  verifySuperAdminDeviceCookie,
} from "@/lib/super-admin-security";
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

  const staffRoles: Role[] = ["STAFF", "ORDER_ADMIN", "MANAGER", "ADMIN", "SUPER_ADMIN"];
  if (!staffRoles.includes(dbUser.role)) {
    redirect("/?error=UnauthorizedAdminAccess");
  }

  if (dbUser.role === "SUPER_ADMIN") {
    const headersList = await headers();
    const trustedDevice = await verifySuperAdminDeviceCookie(dbUser.id, {
      touchLastActive: true,
      ipAddress: getClientIpFromHeaders(headersList),
      userAgent: headersList.get("user-agent") || undefined,
    });
    if (!trustedDevice) {
      redirect("/admin-verify");
    }
  }

  return (
    <TeamPinProvider isSuperAdmin={dbUser.role === "SUPER_ADMIN"}>
      <div className="flex h-screen overflow-hidden bg-neutral-50 dark:bg-neutral-950 text-neutral-900 dark:text-neutral-100 font-sans">
        <AdminSidebar userRole={dbUser.role} />
        <div className="flex-1 flex flex-col h-screen overflow-hidden min-w-0">
          <AdminHeader user={dbUser} />
          <main className="flex-1 overflow-y-auto p-3 sm:p-5 lg:p-6 w-full max-w-[1600px] mx-auto">
            {children}
          </main>
        </div>
      </div>
    </TeamPinProvider>
  );
}
