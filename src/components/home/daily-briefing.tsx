import Link from "next/link";
import { AlertCircle, AlertTriangle, ArrowRight, Info, Loader2 } from "lucide-react";
import type { Briefing } from "~/lib/home-briefing";
import { cn } from "~/lib/utils";

type DailyBriefingProps = {
  briefing: Briefing;
  lastProcessedAt: string | null;
  showCoverageLink: boolean;
};

const ALERT_ICON = {
  warning: AlertTriangle,
  danger: AlertCircle,
  info: Info,
} as const;

function formatTimestamp(iso: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
    timeZoneName: "short",
  }).format(new Date(iso));
}

export function DailyBriefing({
  briefing,
  lastProcessedAt,
  showCoverageLink,
}: DailyBriefingProps): React.JSX.Element {
  const failure = briefing.kind === "failure";
  return (
    <section
      aria-labelledby="briefing-heading"
      className={cn(
        "rounded-card border p-6 sm:p-8",
        failure
          ? "border-danger-border bg-surface-card"
          : "border-brand/15 bg-gradient-to-br from-briefing via-briefing to-surface-card",
      )}
    >
      <p className="text-[12px] font-semibold uppercase tracking-[0.06em] text-selected-text">
        Daily briefing
      </p>
      <h2
        id="briefing-heading"
        className="mt-2 max-w-3xl text-[22px] font-semibold leading-tight tracking-[-0.01em] text-text-primary sm:text-[26px]"
      >
        {briefing.kind === "processing" ? (
          <Loader2
            className="mr-2 inline h-5 w-5 animate-spin align-[-2px] text-brand motion-reduce:animate-none"
            aria-hidden
          />
        ) : null}
        {briefing.headline}
      </h2>

      {briefing.facts.length > 0 ? (
        <ul className="mt-3 flex max-w-3xl flex-wrap gap-x-2 gap-y-1 text-[15px] leading-relaxed text-text-secondary">
          {briefing.facts.map((fact, i) => (
            <li key={fact} className="flex items-center gap-2">
              {i > 0 ? (
                <span aria-hidden className="text-text-muted">
                  ·
                </span>
              ) : null}
              <span className="tabular-nums">{fact}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {briefing.alerts.length > 0 ? (
        <ul className="mt-4 space-y-2">
          {briefing.alerts.map((alert) => {
            const Icon = ALERT_ICON[alert.tone];
            return (
              <li
                key={alert.text}
                className={cn(
                  "flex flex-wrap items-center gap-x-2 gap-y-1 text-[14px] font-medium",
                  alert.tone === "warning" && "text-warning-text",
                  alert.tone === "danger" && "text-danger-text",
                  alert.tone === "info" && "text-text-secondary",
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden />
                <span>{alert.text}</span>
                {alert.action ? (
                  <Link
                    href={alert.action.href}
                    className="rounded-[4px] underline underline-offset-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    {alert.action.label}
                  </Link>
                ) : null}
              </li>
            );
          })}
        </ul>
      ) : null}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Link
          href={briefing.primary.href}
          className="cv-transition inline-flex h-10 items-center gap-2 rounded-[10px] bg-brand px-4 text-[14px] font-semibold text-white hover:bg-brand-mid focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          {briefing.primary.label}
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
        {briefing.secondary ? (
          <Link
            href={briefing.secondary.href}
            className="cv-transition inline-flex h-10 items-center rounded-[10px] border border-surface-border bg-surface-card px-4 text-[14px] font-medium text-text-primary hover:border-brand/35 hover:bg-selected focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {briefing.secondary.label}
          </Link>
        ) : null}
      </div>

      <p className="mt-5 flex flex-wrap gap-x-2 gap-y-1 text-[12.5px] text-text-secondary">
        <span>Based on processed sources only</span>
        {showCoverageLink ? (
          <>
            <span aria-hidden>·</span>
            <Link
              href="/review-session"
              className="rounded-[4px] font-medium text-selected-text underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              View coverage
            </Link>
          </>
        ) : null}
        <span aria-hidden>·</span>
        <span>
          {lastProcessedAt ? (
            <>
              Last processed{" "}
              <time dateTime={lastProcessedAt}>{formatTimestamp(lastProcessedAt)}</time>
            </>
          ) : (
            "Nothing processed yet"
          )}
        </span>
      </p>
    </section>
  );
}
