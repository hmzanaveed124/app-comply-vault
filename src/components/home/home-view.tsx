import Link from "next/link";
import { Suspense } from "react";
import { BarChart3, Upload } from "lucide-react";
import type { HomeSummary } from "~/lib/dashboard-types";
import { buildBriefing, inboxHref } from "~/lib/home-briefing";
import { DailyBriefing } from "./daily-briefing";
import { SummaryStrip } from "./summary-strip";
import { DraftsQueue, ReviewQueue } from "./review-queue";
import { EvidencePanel } from "./evidence-panel";
import { RecentInteractions } from "./recent-interactions";
import { RangeSelector } from "./range-selector";
import { QueueSkeleton } from "./home-skeletons";

const periodFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

type HomeViewProps = {
  summary: HomeSummary;
  workspaceName: string;
  selectedFindingId?: string;
};

export function HomeView({
  summary,
  workspaceName,
  selectedFindingId,
}: HomeViewProps): React.JSX.Element {
  const briefing = buildBriefing(summary);
  const evidence = <EvidencePanel evidence={summary.evidence} rangeLabel={summary.rangeLabel} />;

  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.015em] text-text-primary sm:text-[30px]">
            Home
          </h1>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[14px] text-text-secondary">
            <span className="max-w-[40ch] truncate font-medium text-text-primary" title={workspaceName}>
              {workspaceName}
            </span>
            <span aria-hidden>·</span>
            <span className="tabular-nums">
              {summary.rangeLabel} ({periodFmt.format(new Date(summary.periodStart))} –{" "}
              {periodFmt.format(new Date(summary.generatedAt))})
            </span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <RangeSelector
            basePath="/dashboard"
            current={summary.range}
            keep={{ finding: selectedFindingId }}
          />
          <Link
            href={`/dashboard/reporting?range=${summary.range}`}
            className="cv-transition inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-surface-border bg-surface-card px-3 text-[13px] font-medium text-text-primary hover:border-brand/35 hover:bg-selected focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <BarChart3 className="h-4 w-4 text-text-secondary" aria-hidden />
            Reporting
          </Link>
          <Link
            href="/upload"
            className="cv-transition inline-flex h-9 items-center gap-1.5 rounded-[10px] border border-surface-border bg-surface-card px-3 text-[13px] font-medium text-text-primary hover:border-brand/35 hover:bg-selected focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <Upload className="h-4 w-4 text-text-secondary" aria-hidden />
            Upload meeting
          </Link>
        </div>
      </header>

      <DailyBriefing
        briefing={briefing}
        lastProcessedAt={summary.lastProcessedAt}
        showCoverageLink={summary.canSupervise}
      />

      <SummaryStrip summary={summary} />

      {summary.canSupervise ? (
        summary.queue ? (
          <Suspense fallback={<QueueSkeleton />}>
            <ReviewQueue
              items={summary.queue.items}
              total={summary.queue.total}
              inboxHref={inboxHref(summary.workspaceId, "escalated")}
              aside={evidence}
            />
          </Suspense>
        ) : (
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(320px,380px)]">
            <section className="rounded-card border border-danger-border bg-surface-card px-5 py-6">
              <h2 className="text-[16px] font-semibold text-text-primary">Next actions</h2>
              <p className="mt-1 text-[13px] text-text-secondary">
                The review queue couldn&apos;t be loaded. Refresh, or open the{" "}
                <Link
                  href={inboxHref(summary.workspaceId, "escalated")}
                  className="font-medium text-selected-text underline underline-offset-2"
                >
                  priority inbox
                </Link>
                .
              </p>
            </section>
            {evidence}
          </div>
        )
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(320px,380px)]">
          {summary.drafts ? (
            <DraftsQueue items={summary.drafts.items} total={summary.drafts.total} />
          ) : (
            <section className="rounded-card border border-danger-border bg-surface-card px-5 py-6">
              <h2 className="text-[16px] font-semibold text-text-primary">Next actions</h2>
              <p className="mt-1 text-[13px] text-text-secondary">
                Drafts couldn&apos;t be loaded. Refresh to try again.
              </p>
            </section>
          )}
          {evidence}
        </div>
      )}

      <RecentInteractions rows={summary.recent} />
    </div>
  );
}
