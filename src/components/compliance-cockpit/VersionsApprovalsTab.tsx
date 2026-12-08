"use client";

import type {
  FirmProfileVersionDto,
  SuppressionLogEntryDto,
} from "~/lib/firm-profile-types";

type VersionsApprovalsTabProps = {
  versions: FirmProfileVersionDto[];
  publishedVersionNumber: number;
  needsReapproval: boolean;
  suppressionLog: SuppressionLogEntryDto[];
  onApprove: () => void;
  canWrite: boolean;
};

export function VersionsApprovalsTab({
  versions,
  publishedVersionNumber,
  needsReapproval,
  suppressionLog,
  onApprove,
  canWrite,
}: VersionsApprovalsTabProps): React.JSX.Element {
  const approved = versions.filter((v) => v.versionType === "APPROVED");
  const setups = versions.filter((v) => v.versionType === "INITIAL_SETUP");

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-surface-border bg-surface-muted/40 p-4 text-sm text-text-secondary">
        A published playbook means approved review instructions. It does not
        certify that the firm or every interaction is compliant. Historical
        runs retain the version they used after a newer version is published.
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-text-primary">
            Current published version:{" "}
            {publishedVersionNumber > 0 ? `v${publishedVersionNumber}` : "None"}
          </p>
          {needsReapproval ? (
            <p className="mt-1 text-xs text-warning-text">
              Draft changes are awaiting approval.
            </p>
          ) : null}
        </div>
        {canWrite ? (
          <button
            type="button"
            className="rounded-md bg-brand px-3 py-2 text-sm text-white"
            onClick={onApprove}
          >
            Review changes and approve
          </button>
        ) : null}
      </div>

      <section>
        <h3 className="text-sm font-semibold text-text-primary">
          Published versions
        </h3>
        {approved.length === 0 ? (
          <p className="mt-2 text-sm text-text-muted">
            No approved versions yet. Complete firm context and checks, then
            approve an explicit version.
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {approved.map((v) => {
              const isCurrent =
                v.supersededAt == null &&
                v.versionNumber === publishedVersionNumber;
              return (
                <li
                  key={v.id}
                  className="rounded-lg border border-surface-border bg-surface-card p-3"
                >
                  <div className="flex flex-wrap items-center gap-2 text-sm">
                    <span className="font-medium text-text-primary">
                      {v.versionNumber != null
                        ? `v${v.versionNumber}`
                        : "Approved"}
                    </span>
                    <span
                      className={`rounded px-2 py-0.5 text-[10px] font-medium ${
                        isCurrent
                          ? "bg-brand/10 text-brand-dark"
                          : "bg-surface-muted text-text-muted"
                      }`}
                    >
                      {isCurrent ? "Published" : "Superseded"}
                    </span>
                    <span className="text-xs text-text-muted">
                      {new Date(v.approvedAt).toLocaleString()}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-text-secondary">
                    {v.changeRationale ?? "No rationale recorded (legacy approval)."}
                  </p>
                  <p className="mt-1 text-[11px] text-text-muted">
                    Approver: {v.approvedByUserId ?? "—"} ·{" "}
                    {v.snapshotSummary.configuredCheckCount} configured checks ·{" "}
                    {v.snapshotSummary.categoryCount} categories · id {v.id}
                  </p>
                  {v.supersededAt ? (
                    <p className="mt-1 text-[11px] text-text-muted">
                      Superseded {new Date(v.supersededAt).toLocaleString()}
                    </p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {setups.length > 0 ? (
        <section>
          <h3 className="text-sm font-semibold text-text-primary">
            Initial setup records
          </h3>
          <ul className="mt-2 space-y-2 text-xs text-text-secondary">
            {setups.map((v) => (
              <li key={v.id}>
                Setup snapshot · {new Date(v.approvedAt).toLocaleString()} ·{" "}
                {v.id}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section>
        <h3 className="text-sm font-semibold text-text-primary">
          Configuration history (legacy suppression)
        </h3>
        <p className="mt-1 text-xs text-text-secondary">
          Legacy suppression entries are retained with their original meaning.
          They are not human review decisions and do not clear new observations.
          Decision history for observations lives in Daily review / meeting
          remediation.
        </p>
        <ul className="mt-3 max-h-64 space-y-2 overflow-y-auto">
          {suppressionLog.length === 0 ? (
            <li className="text-xs text-text-muted">No legacy suppression entries.</li>
          ) : (
            suppressionLog.map((entry) => (
              <li
                key={entry.id}
                className="border-l-2 border-surface-border pl-2 text-xs"
              >
                <span className="font-medium text-text-primary">
                  {entry.categoryDisplayName}
                </span>{" "}
                · legacy {entry.action.toLowerCase()} ·{" "}
                {new Date(entry.createdAt).toLocaleString()}
                {entry.evidenceSnapshot ? (
                  <div className="text-text-secondary">{entry.evidenceSnapshot}</div>
                ) : null}
              </li>
            ))
          )}
        </ul>
      </section>
    </div>
  );
}
