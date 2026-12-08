import type { FinalizeStrip } from "~/lib/dashboard-types";
import { DashboardCard, Metric } from "~/components/dashboard/dashboard-card";

type TimeToFinalizeCardProps = {
  strip: FinalizeStrip;
  avgDays: number | null;
};

export function TimeToFinalizeCard({ strip, avgDays }: TimeToFinalizeCardProps): React.JSX.Element {
  const max = strip.maxDays || 1;
  const clampPct = (pct: number): number => Math.max(2, Math.min(96, pct));
  const displayAvg = avgDays === null ? "—" : Math.round(avgDays * 10) / 10;

  return (
    <DashboardCard
      title="Time to finalise"
      description="From meeting date to finalisation, for meetings finalised in this period."
      link={{ href: "/audit-packs", label: "By meeting" }}
    >
      <Metric value={displayAvg} unit="days on average" />
      <div className="relative mt-3 h-[42px]" role="img" aria-label="Distribution of days to finalise per meeting">
        <div className="absolute left-0 right-0 top-[19px] h-0.5 rounded-[1px] bg-surface-muted" />
        <div className="absolute top-[34px] left-0 text-[11px] tabular-nums text-text-secondary">0d</div>
        {strip.points.length === 0 ? (
          <div className="absolute left-1/2 top-[6px] -translate-x-1/2 text-[12px] text-text-secondary">
            No meetings finalised in this period
          </div>
        ) : (
          strip.points.map((p, i) => (
            <div
              key={`${p.meetingId}-${i}`}
              title={`${p.days}d`}
              className="absolute top-[15px] h-[9px] w-[9px] rounded-full border-2 border-surface-card bg-text-primary shadow-[0_0_0_1px_var(--cv-surface-border)]"
              style={{ left: `${clampPct((p.days / max) * 100)}%` }}
            />
          ))
        )}
        <div className="absolute top-[34px] right-0 text-[11px] tabular-nums text-text-secondary">
          {strip.maxDays}d
        </div>
      </div>
      {strip.points.length > 0 ? (
        <p className="mt-2 text-[12px] text-text-secondary">
          Showing {strip.points.length} most recent finalised meeting
          {strip.points.length === 1 ? "" : "s"}. No finalisation target is configured.
        </p>
      ) : null}
    </DashboardCard>
  );
}
