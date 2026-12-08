import Link from "next/link";
import { ChevronRight, Flag, Loader2 } from "lucide-react";
import type { HomeRecentRow } from "~/lib/dashboard-types";
import { DashboardStatusBadge } from "~/components/dashboard/dashboard-status-badge";
import { SupersessionBadge } from "~/components/meetings/supersession-badge";

const dateFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function FindingsNote({ row }: { row: HomeRecentRow }): React.JSX.Element {
  if (!row.processed) {
    return (
      <span className="inline-flex items-center gap-1 text-[12.5px] text-text-secondary">
        <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" aria-hidden />
        Not processed yet
      </span>
    );
  }
  if (row.openFlags === 0) {
    return <span className="text-[12.5px] text-text-secondary">No open findings</span>;
  }
  return (
    <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-warning-text">
      <Flag className="h-3.5 w-3.5" aria-hidden />
      {row.openFlags} open finding{row.openFlags === 1 ? "" : "s"}
    </span>
  );
}

export function RecentInteractions({ rows }: { rows: HomeRecentRow[] | null }): React.JSX.Element {
  return (
    <section
      aria-labelledby="recent-heading"
      className="rounded-card border border-surface-border bg-surface-card"
    >
      <div className="flex items-center justify-between gap-2 px-5 pb-2 pt-4">
        <div>
          <h2 id="recent-heading" className="text-[16px] font-semibold text-text-primary">
            Recent interactions
          </h2>
          <p className="text-[12px] text-text-secondary">Most recent by meeting date</p>
        </div>
        <Link
          href="/interaction-log"
          className="rounded-[4px] text-[13px] font-semibold text-selected-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          View all
        </Link>
      </div>
      {rows === null ? (
        <p className="px-5 pb-5 text-[13px] text-text-secondary">
          Recent interactions couldn&apos;t be loaded. Refresh to try again.
        </p>
      ) : rows.length === 0 ? (
        <div className="px-5 pb-5">
          <p className="text-[13px] text-text-secondary">No meetings yet.</p>
          <Link
            href="/upload"
            className="mt-2 inline-flex rounded-[4px] text-[13px] font-semibold text-selected-text hover:underline"
          >
            Upload a meeting
          </Link>
        </div>
      ) : (
        <ul className="divide-y divide-surface-border border-t border-surface-border">
          {rows.map((row) => (
            <li key={row.id}>
              <Link
                href={`/meetings/${row.id}`}
                className="cv-transition group grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1 px-5 py-3 hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)_auto_auto]"
              >
                <span className="min-w-0">
                  <span className="flex items-center gap-2">
                    <span className="truncate text-[14px] font-semibold text-text-primary">
                      {row.clientName}
                    </span>
                    <SupersessionBadge
                      supersededById={row.supersededById}
                      supersedesId={row.supersedesId}
                    />
                  </span>
                  <span className="block truncate text-[12.5px] text-text-secondary">
                    {row.meetingType} · {dateFmt.format(new Date(row.date))}
                  </span>
                </span>
                <span className="hidden sm:block">
                  <FindingsNote row={row} />
                </span>
                <DashboardStatusBadge
                  status={row.status}
                  label={row.statusLabel}
                  processing={!row.processed}
                />
                <ChevronRight
                  className="hidden h-4 w-4 text-text-muted group-hover:text-text-secondary sm:block"
                  aria-hidden
                />
                <span className="col-span-2 sm:hidden">
                  <FindingsNote row={row} />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
