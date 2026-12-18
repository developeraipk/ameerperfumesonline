import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { SuperAdminVerifyGate } from "@/components/admin/super-admin-verify-gate";
import {
  getActiveSuperAdminOtpCooldown,
  getClientIpFromHeaders,
  getSuperAdminAlertEmail,
  maskEmailAddress,
  parseDeviceLabel,
  verifySuperAdminDeviceCookie,
} from "@/lib/super-admin-security";

export const dynamic = "force-dynamic";

export default async function AdminVerifyPage() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login?callbackUrl=/admin");
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: session.user.id },
    select: { id: true, name: true, email: true, role: true, isActive: true },
  });

  if (!dbUser || !dbUser.isActive) {
    redirect("/login?error=InactiveAccount");
  }

  // Only SUPER_ADMIN requires the owner OTP gate; other roles go straight to /admin (or rejected by AdminLayout)
  if (dbUser.role !== "SUPER_ADMIN") {
    redirect("/admin");
  }

  const trustedDevice = await verifySuperAdminDeviceCookie(dbUser.id);
  if (trustedDevice) {
    redirect("/admin");
  }

  const headersList = await headers();
  const deviceLabel = parseDeviceLabel(headersList.get("user-agent"));
  const ipAddress = getClientIpFromHeaders(headersList);
  const { cooldownSeconds, hasActiveOtp } = await getActiveSuperAdminOtpCooldown(
    dbUser.id
  );

  return (
    <SuperAdminVerifyGate
      adminName={dbUser.name}
      adminEmail={dbUser.email}
      alertEmailMasked={maskEmailAddress(getSuperAdminAlertEmail())}
      deviceLabel={deviceLabel}
      ipAddress={ipAddress}
      initialCooldownSeconds={cooldownSeconds}
      initialHasActiveOtp={hasActiveOtp}
    />
  );
}
