import { redirect } from "next/navigation";
import { auth } from "~/server/auth";
import { db } from "~/server/db";
import { buildDashboardSummary } from "~/server/dashboard/build-dashboard-summary";
import { getSupervisionSummary } from "~/server/supervision/service";
import { redirectPathForMissingWorkspace } from "~/server/workspace/no-workspace-redirect";
import {
  DASHBOARD_RANGE_META,
  isDashboardRange,
  type DashboardRange,
} from "~/lib/dashboard-types";
import { RangeSelector } from "~/components/home/range-selector";
import { SelectivityCard } from "~/components/dashboard/selectivity-card";
import { FlagActivityCard } from "~/components/dashboard/flag-activity-card";
import { FlagAgingCard } from "~/components/dashboard/flag-aging-card";
import { DispositionsCard } from "~/components/dashboard/dispositions-card";
import { TimeToFinalizeCard } from "~/components/dashboard/time-to-finalize-card";
import { AdvisorsTable } from "~/components/dashboard/advisors-table";

export const dynamic = "force-dynamic";

const DAY_MS = 24 * 60 * 60 * 1000;

export default async function ReportingPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string | string[] }>;
}): Promise<React.JSX.Element> {
  const session = await auth();
  if (!session?.user?.workspaceId) {
    if (!session?.user) redirect("/auth/signin");
    redirect(await redirectPathForMissingWorkspace(session.user.id, session.user.email));
  }
  const workspaceId = session.user.workspaceId;
  const { range: rawRange } = await searchParams;
  const range: DashboardRange = isDashboardRange(rawRange) ? rawRange : "90d";
  const now = new Date();
  const periodStart = new Date(now.getTime() - DASHBOARD_RANGE_META[range].days * DAY_MS);

  const [summary, supervision] = await Promise.all([
    buildDashboardSummary(db, workspaceId, range),
    getSupervisionSummary(db, workspaceId, { dateFrom: periodStart, dateTo: now }),
  ]);

  return (
    <div className="min-h-0 bg-surface-page px-4 py-6 sm:px-6 lg:py-8">
      <div className="mx-auto w-full max-w-[1240px] space-y-6">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.015em] text-text-primary sm:text-[30px]">
              Reporting
            </h1>
            <p className="mt-1 text-[14px] text-text-secondary">
              {DASHBOARD_RANGE_META[range].label} · supervision volume, finding activity and
              advisor certification
            </p>
          </div>
          <RangeSelector basePath="/dashboard/reporting" current={range} />
        </header>

        <SelectivityCard summary={supervision} />

        <div className="grid gap-4 lg:grid-cols-2">
          <FlagActivityCard
            data={summary.flagActivity}
            openFlags={summary.openFlags}
            openedDelta={summary.flagsOpenedThisWeek}
          />
          <FlagAgingCard aging={summary.flagAging} />
          <DispositionsCard dispositions={summary.dispositions} rangeLabel={range} />
          <TimeToFinalizeCard strip={summary.finalizeStrip} avgDays={summary.finalizeStrip.avgDays} />
        </div>

        <AdvisorsTable advisors={summary.advisors} rangeLabel={range} />
      </div>
    </div>
  );
}
