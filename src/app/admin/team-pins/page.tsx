import { assertAdminPageAccess } from "@/lib/auth-utils";
import { getTeamMembersWithStatsAndLogs } from "@/lib/team-pins";
import { TeamPinsManager } from "@/components/admin/team-pins-manager";
import { KeyRound } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminTeamPinsPage() {
  await assertAdminPageAccess(["SUPER_ADMIN"], "/admin");

  const { members, stats, logs } = await getTeamMembersWithStatsAndLogs({ limit: 300 });

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-gold/15 border border-gold/30 flex items-center justify-center text-gold-dark dark:text-gold">
              <KeyRound className="w-4 h-4" />
            </div>
            <h1 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-white">
              Super Admin Team &amp; T-PIN
            </h1>
          </div>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 max-w-2xl">
            Har team member ka personal 4–6 digit T-PIN manage karein aur check karein ke kis member ne kaunsa order confirm, paid, COD convert ya cancel kiya.
          </p>
        </div>
      </div>

      <TeamPinsManager
        initialMembers={members}
        initialStats={stats}
        initialLogs={logs}
      />
    </div>
  );
}
