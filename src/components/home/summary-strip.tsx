import Link from "next/link";
import type { HomeSummary } from "~/lib/dashboard-types";
import { inboxHref } from "~/lib/home-briefing";
import { MetricInfoTooltip } from "~/components/supervision/metric-info-tooltip";
import { cn } from "~/lib/utils";

type Metric = {
  key: string;
  label: string;
  value: number | null;
  scope: string;
  definition: string;
  href?: string;
  tone?: "warning" | "danger";
};

function buildMetrics(s: HomeSummary): Metric[] {
  const period = s.rangeLabel.toLowerCase();
  const metrics: Metric[] = [
    {
      key: "processed",
      label: "Interactions processed",
      value: s.interactionsProcessed,
      scope: period,
      definition:
        "Meetings and email threads with a recorded supervisory outcome, counted by interaction date within the selected period.",
      href: "/interaction-log",
    },
  ];
  if (s.canSupervise) {
    metrics.push(
      {
        key: "findings",
        label: "Findings awaiting review",
        value: s.queue?.total ?? null,
        scope: "open now",
        definition:
          "Escalated findings in this firm with an open, in-remediation or pending-verification status, regardless of when they were raised.",
        href: inboxHref(s.workspaceId, "escalated"),
      },
      {
        key: "overdue",
        label: "Past due date",
        value: s.queue?.overdue ?? null,
        scope: s.queue ? `of ${s.queue.withDueDate} with a due date` : "open now",
        definition:
          "Open findings whose review due date, or earliest open remediation task due date, has passed. Findings without a due date are not counted.",
        tone: (s.queue?.overdue ?? 0) > 0 ? "warning" : undefined,
        href: inboxHref(s.workspaceId, "escalated"),
      },
    );
  }
  metrics.push({
    key: "remediation",
    label: "Open remediation",
    value: s.openRemediation,
    scope: "open now",
    definition:
      "Remediation tasks that are open or in progress. A finding can have several tasks, so this is not added to the findings count.",
    href: s.canSupervise ? inboxHref(s.workspaceId, "remediation") : undefined,
  });
  if ((s.drafts?.total ?? 0) > 0 || !s.canSupervise) {
    metrics.push({
      key: "drafts",
      label: "Drafts to certify",
      value: s.drafts?.total ?? null,
      scope: "open now",
      definition: "Meeting drafts in Draft or Draft ready status awaiting adviser certification.",
      href: "/review",
    });
  }
  if (s.processing && (s.processing.inProgress > 0 || s.processing.failed > 0)) {
    metrics.push({
      key: "processing",
      label: s.processing.failed > 0 ? "Processing failed" : "Processing",
      value: s.processing.failed > 0 ? s.processing.failed : s.processing.inProgress,
      scope:
        s.processing.failed > 0
          ? `${s.processing.inProgress} still in progress`
          : "in progress now",
      definition:
        "Meetings still uploading or processing, and meetings held because processing failed. Neither is reflected in findings yet.",
      tone: s.processing.failed > 0 ? "danger" : undefined,
      href: s.processing.failed > 0 ? "/interaction-log?outcome=HELD" : "/interaction-log",
    });
  }
  return metrics;
}

export function SummaryStrip({ summary }: { summary: HomeSummary }): React.JSX.Element {
  const metrics = buildMetrics(summary);
  return (
    <section aria-label="Operational summary">
      <dl className="grid grid-cols-2 overflow-hidden rounded-card border border-surface-border bg-surface-card sm:grid-cols-3 lg:flex lg:divide-x lg:divide-surface-border">
        {metrics.map((m) => {
          const value =
            m.value === null ? (
              <span className="text-[14px] font-medium text-text-secondary">Unavailable</span>
            ) : (
              <span
                className={cn(
                  "text-[22px] font-semibold leading-none tabular-nums",
                  m.tone === "warning" && "text-warning-text",
                  m.tone === "danger" && "text-danger-text",
                  !m.tone && "text-text-primary",
                )}
              >
                {m.value}
              </span>
            );
          return (
            <div
              key={m.key}
              className="min-w-0 border-b border-surface-border px-4 py-3.5 last:border-b-0 lg:flex-1 lg:border-b-0"
            >
              <dt className="flex items-center gap-1 text-[12.5px] font-medium text-text-secondary">
                <span className="truncate">{m.label}</span>
                <MetricInfoTooltip label={m.label} explanation={m.definition} />
              </dt>
              <dd className="mt-2">
                {m.href && m.value !== null ? (
                  <Link
                    href={m.href}
                    className="cv-transition inline-flex rounded-[4px] hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label={`${m.label}: ${m.value}, ${m.scope}`}
                  >
                    {value}
                  </Link>
                ) : (
                  value
                )}
                <span className="mt-1 block truncate text-[12px] text-text-secondary">{m.scope}</span>
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
