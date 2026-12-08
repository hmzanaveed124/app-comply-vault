import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import type { HomeEvidence } from "~/lib/dashboard-types";

type EvidencePanelProps = {
  evidence: HomeEvidence | null;
  rangeLabel: string;
};

function Row({
  label,
  value,
  emphasis,
}: {
  label: string;
  value: number;
  emphasis?: boolean;
}): React.JSX.Element {
  return (
    <div className="flex items-baseline justify-between gap-3 py-1.5">
      <dt
        className={
          emphasis
            ? "flex items-center gap-1.5 text-[13px] font-medium text-warning-text"
            : "text-[13px] text-text-secondary"
        }
      >
        {emphasis ? <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden /> : null}
        {label}
      </dt>
      <dd
        className={
          emphasis
            ? "text-[13px] font-semibold tabular-nums text-warning-text"
            : "text-[13px] font-medium tabular-nums text-text-primary"
        }
      >
        {value}
      </dd>
    </div>
  );
}

export function EvidencePanel({ evidence, rangeLabel }: EvidencePanelProps): React.JSX.Element {
  const pct =
    evidence && evidence.meetingsInPeriod > 0
      ? Math.round((evidence.finalised / evidence.meetingsInPeriod) * 100)
      : 0;
  return (
    <section
      aria-labelledby="evidence-heading"
      className="rounded-card border border-surface-border bg-surface-card p-5"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="evidence-heading" className="text-[16px] font-semibold text-text-primary">
          Evidence completeness
        </h2>
        <span className="text-[12px] text-text-secondary">{rangeLabel}</span>
      </div>

      {evidence === null ? (
        <p className="mt-3 text-[13px] text-text-secondary">
          Evidence status couldn&apos;t be loaded. Refresh to try again.
        </p>
      ) : evidence.meetingsInPeriod === 0 ? (
        <p className="mt-3 text-[13px] text-text-secondary">
          No meetings dated in this period. Choose a longer period or upload a meeting.
        </p>
      ) : (
        <>
          <p className="mt-3 text-[14px] text-text-primary">
            <span className="text-[22px] font-semibold tabular-nums">{evidence.finalised}</span>
            <span className="text-text-secondary">
              {" "}
              of {evidence.meetingsInPeriod} meeting{evidence.meetingsInPeriod === 1 ? "" : "s"}{" "}
              finalised
            </span>
          </p>
          <div
            className="mt-2 h-2 overflow-hidden rounded-full bg-surface-muted"
            role="img"
            aria-label={`${pct}% of meetings in this period finalised`}
          >
            <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
          </div>
          <dl className="mt-3 divide-y divide-surface-border">
            <Row label="Awaiting sign-off or finalisation" value={evidence.awaitingSignOff} />
            <Row label="In draft or adviser review" value={evidence.inDraftOrReview} />
            {evidence.notYetProcessed > 0 ? (
              <Row label="Not processed yet" value={evidence.notYetProcessed} />
            ) : null}
            {evidence.finalisedWithOpenFinding > 0 ? (
              <Row
                label="Finalised, with an open finding"
                value={evidence.finalisedWithOpenFinding}
                emphasis
              />
            ) : null}
          </dl>
        </>
      )}

      <p className="mt-3 text-[12px] leading-relaxed text-text-secondary">
        Counts current (non-superseded) meetings dated in the period. Finalisation records that
        a meeting&apos;s documentation was completed; it doesn&apos;t resolve open findings or
        establish regulatory compliance.
      </p>
      <Link
        href="/audit-packs"
        className="mt-3 inline-flex rounded-[4px] text-[13px] font-semibold text-selected-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        Evidence &amp; export packs
      </Link>
    </section>
  );
}
