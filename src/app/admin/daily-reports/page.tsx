import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import { AdminService } from "@/services/admin-service";
import { DailyOrderAnalytics } from "@/components/admin/daily-order-analytics";

export const dynamic = "force-dynamic";

export default async function DailyReportsPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/admin/daily-reports");
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { role: true, isActive: true },
  });

  if (!dbUser || !dbUser.isActive) {
    redirect("/login");
  }

  // Strictly for Super Admin / Admin executive oversight
  if (dbUser.role !== "SUPER_ADMIN" && dbUser.role !== "ADMIN") {
    redirect("/admin");
  }

  const initialData = await AdminService.getDailyOrdersReport();

  return (
    <div className="w-full">
      <DailyOrderAnalytics initialData={initialData} />
    </div>
  );
}
