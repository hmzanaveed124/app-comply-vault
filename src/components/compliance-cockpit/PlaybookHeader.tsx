"use client";

import Link from "next/link";
import { Button } from "~/components/ui/button";
import type { FirmProfileDto } from "~/lib/firm-profile-types";

type PlaybookHeaderProps = {
  workspaceName: string;
  profile: FirmProfileDto;
  canWrite: boolean;
  needsReapproval: boolean;
  invalidatedApprovalAt: string | null;
  configuredCheckCount: number;
  publishedCheckCount: number;
  onReviewChanges: () => void;
};

function statusBadge(args: {
  needsReapproval: boolean;
  publishedVersionNumber: number;
  approvedAt: string | null;
}): { label: string; className: string } {
  if (args.needsReapproval) {
    return {
      label: "Draft changes pending approval",
      className: "bg-warning-bg text-warning-text",
    };
  }
  if (args.publishedVersionNumber > 0 && args.approvedAt) {
    return {
      label: `Published v${args.publishedVersionNumber}`,
      className: "bg-brand/10 text-brand-dark",
    };
  }
  return {
    label: "Not yet published",
    className: "bg-surface-muted text-text-secondary",
  };
}

export function PlaybookHeader({
  workspaceName,
  profile,
  canWrite,
  needsReapproval,
  invalidatedApprovalAt,
  configuredCheckCount,
  publishedCheckCount,
  onReviewChanges,
}: PlaybookHeaderProps): React.JSX.Element {
  const badge = statusBadge({
    needsReapproval,
    publishedVersionNumber: profile.publishedVersionNumber,
    approvedAt: profile.approvedAt,
  });
  const effectiveDate = profile.approvedAt
    ? new Date(profile.approvedAt).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : null;

  return (
    <header className="border-b border-surface-border bg-surface-card px-4 py-5 sm:px-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 space-y-2">
          <div>
            <h1 className="text-xl font-semibold text-text-primary">
              Review Playbook
            </h1>
            <p className="mt-1 text-sm text-text-secondary">
              Define how this firm&apos;s interactions are reviewed.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="font-medium text-text-primary">{workspaceName}</span>
            {profile.crdNumber ? (
              <span className="rounded bg-surface-muted px-2 py-0.5 text-[11px] text-text-muted">
                CRD {profile.crdNumber}
              </span>
            ) : null}
            <span
              className={`rounded px-2 py-0.5 text-[11px] font-medium ${badge.className}`}
            >
              {badge.label}
            </span>
            {effectiveDate ? (
              <span className="text-[11px] text-text-muted">
                Effective {effectiveDate}
              </span>
            ) : null}
          </div>
          <p className="max-w-2xl text-xs text-text-secondary">
            Active approach: {publishedCheckCount} published check
            {publishedCheckCount === 1 ? "" : "s"}
            {configuredCheckCount !== publishedCheckCount
              ? ` · ${configuredCheckCount} configured (including draft)`
              : ""}
            . Activating a playbook is an internal configuration operation — it
            does not certify that the firm or every interaction is compliant.
          </p>
          {needsReapproval && invalidatedApprovalAt ? (
            <p className="rounded-md border border-semantic-warning/30 bg-warning-bg px-3 py-2 text-xs text-warning-text">
              Setup changes since last approval — review and approve an explicit
              version before treating instructions as published.
            </p>
          ) : null}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/review-session"
            className="rounded-md border border-surface-border px-3 py-2 text-sm text-text-secondary hover:bg-surface-hover"
          >
            Open Daily review
          </Link>
          {canWrite ? (
            <Button
              type="button"
              className="bg-brand text-white hover:bg-brand-hover"
              onClick={onReviewChanges}
            >
              {needsReapproval || profile.publishedVersionNumber === 0
                ? "Review changes"
                : "Approve new version"}
            </Button>
          ) : null}
        </div>
      </div>
    </header>
  );
}
