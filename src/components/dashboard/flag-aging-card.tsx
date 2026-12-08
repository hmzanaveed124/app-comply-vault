import { AlertCircle } from "lucide-react";
import type { FlagAging } from "~/lib/dashboard-types";
import { DashboardCard, Metric } from "~/components/dashboard/dashboard-card";

type FlagAgingCardProps = {
  aging: FlagAging;
};

export function FlagAgingCard({ aging }: FlagAgingCardProps): React.JSX.Element {
  const total = aging.buckets.reduce((sum, b) => sum + b.count, 0);

  return (
    <DashboardCard title="Finding age" description="Open findings, by days since raised.">
      <Metric
        value={aging.avgDaysOpen === null ? "—" : aging.avgDaysOpen}
        unit={`days open on average · ${total} open`}
      />
      <div className="my-3 flex h-2 gap-0.5 overflow-hidden rounded-[4px]">
        {total === 0 ? (
          <div className="h-full flex-1 rounded-[2px] bg-surface-muted" />
        ) : (
          aging.buckets.map((b) =>
            b.count > 0 ? (
              <div
                key={b.label}
                className="rounded-[2px]"
                style={{ flexGrow: b.count, flexBasis: 0, background: b.color }}
              />
            ) : null,
          )
        )}
      </div>
      <div className="flex flex-wrap gap-3.5">
        {aging.buckets.map((b) => (
          <div key={b.label} className="flex items-center gap-1.5 text-[11.5px] text-text-primary">
            <span className="h-2 w-2 rounded-[2px]" style={{ background: b.color }} />
            <b className="tabular-nums text-text-primary">{b.count}</b>&nbsp;{b.label}
          </div>
        ))}
      </div>
      {aging.pastSla > 0 ? (
        <div className="mt-3 flex items-center gap-1.5 border-t border-surface-border pt-3 text-[12px] font-semibold text-warning-text">
          <AlertCircle className="h-[13px] w-[13px] shrink-0" strokeWidth={2} aria-hidden />
          {aging.pastSla} open longer than {aging.slaDays} days
        </div>
      ) : (
        <div className="mt-3 border-t border-surface-border pt-3 text-[12px] text-text-secondary">
          None open longer than {aging.slaDays} days
        </div>
      )}
      <p className="mt-1.5 text-[11.5px] text-text-secondary">
        {aging.slaDays} days is a reporting bucket, not a configured review SLA.
      </p>
    </DashboardCard>
  );
}
