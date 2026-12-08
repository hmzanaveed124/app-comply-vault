import Link from "next/link";
import { DASHBOARD_RANGES, DASHBOARD_RANGE_META, type DashboardRange } from "~/lib/dashboard-types";
import { cn } from "~/lib/utils";

type RangeSelectorProps = {
  basePath: string;
  current: DashboardRange;
  /** Params to carry across range changes (e.g. the selected finding). */
  keep?: Record<string, string | undefined>;
};

export function RangeSelector({ basePath, current, keep }: RangeSelectorProps): React.JSX.Element {
  return (
    <div
      className="inline-flex rounded-[10px] border border-surface-border bg-surface-card p-0.5"
      role="group"
      aria-label="Reporting period"
    >
      {DASHBOARD_RANGES.map((r) => {
        const active = r === current;
        const params = new URLSearchParams({ range: r });
        for (const [k, v] of Object.entries(keep ?? {})) if (v) params.set(k, v);
        return (
          <Link
            key={r}
            href={`${basePath}?${params.toString()}`}
            scroll={false}
            aria-current={active ? "true" : undefined}
            aria-label={DASHBOARD_RANGE_META[r].label}
            className={cn(
              "cv-transition rounded-[8px] px-3 py-1 text-[12.5px] font-medium tabular-nums focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              active
                ? "bg-selected text-selected-text"
                : "text-text-secondary hover:bg-surface-muted hover:text-text-primary",
            )}
          >
            {r}
          </Link>
        );
      })}
    </div>
  );
}
