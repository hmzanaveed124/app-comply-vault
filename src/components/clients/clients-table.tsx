import Link from "next/link";
import { ChevronRight, Flag, Mail, Video } from "lucide-react";
import type { ClientHealthRow } from "~/lib/dashboard-types";
import { isEmailIntelligenceEnabled } from "~/lib/feature-flags";

const TH =
  "border-b border-surface-border px-5 py-2.5 text-left text-[12px] font-medium text-text-secondary whitespace-nowrap";
const TD = "border-b border-surface-border px-5 py-3 align-middle";

const dateFmt = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function clientHref(c: ClientHealthRow, emailIntel: boolean): string {
  return emailIntel && c.clientId
    ? `/clients/${c.clientId}`
    : `/clients/overview?name=${encodeURIComponent(c.clientName)}`;
}

export function ClientsTable({ clients }: { clients: ClientHealthRow[] }): React.JSX.Element {
  const emailIntel = isEmailIntelligenceEnabled();
  const sorted = [...clients].sort(
    (a, b) => b.openFlags - a.openFlags || a.clientName.localeCompare(b.clientName),
  );

  if (sorted.length === 0) {
    return (
      <div className="rounded-card border border-surface-border bg-surface-card px-5 py-12 text-center">
        <p className="text-[14px] font-medium text-text-primary">No clients yet</p>
        <p className="mt-1 text-[13px] text-text-secondary">
          Clients appear here once meetings are uploaded and attributed.
        </p>
        <Link
          href="/upload"
          className="mt-3 inline-flex rounded-[4px] text-[13px] font-semibold text-selected-text hover:underline"
        >
          Upload a meeting
        </Link>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-card border border-surface-border bg-surface-card">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-[13.5px]">
          <caption className="sr-only">
            Clients in this workspace, sorted by open findings
          </caption>
          <thead>
            <tr>
              <th scope="col" className={TH}>Client</th>
              <th scope="col" className={TH}>Meetings processed</th>
              <th scope="col" className={`${TH} text-right`}>Open findings</th>
              <th scope="col" className={TH}>{emailIntel ? "Last activity" : "Last meeting"}</th>
              <th scope="col" className={TH}>
                <span className="sr-only">Open</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {sorted.map((c) => {
              const href = clientHref(c, emailIntel);
              const activityIso = emailIntel ? c.lastActivity : c.lastMeeting;
              const pct = c.coverageTotal === 0 ? 0 : (c.coverageDone / c.coverageTotal) * 100;
              return (
                <tr
                  key={c.clientId ?? c.clientName}
                  className="cv-transition last:[&>td]:border-b-0 hover:bg-surface-muted"
                >
                  <td className={`${TD} max-w-[320px] font-semibold text-text-primary`}>
                    <Link
                      href={href}
                      className="block truncate rounded-[4px] hover:text-selected-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {c.clientName}
                    </Link>
                  </td>
                  <td className={TD}>
                    {c.coverageTotal === 0 ? (
                      <span className="text-text-secondary">No meetings</span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <span className="h-1.5 w-16 overflow-hidden rounded-full bg-surface-muted" aria-hidden>
                          <span className="block h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
                        </span>
                        <span className="tabular-nums text-text-primary">
                          {c.coverageDone} of {c.coverageTotal}
                        </span>
                      </span>
                    )}
                  </td>
                  <td className={`${TD} text-right tabular-nums`}>
                    {c.openFlags === 0 ? (
                      <span className="text-text-secondary">None</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 font-semibold text-warning-text">
                        <Flag className="h-3.5 w-3.5" aria-hidden />
                        {c.openFlags}
                      </span>
                    )}
                  </td>
                  <td className={`${TD} whitespace-nowrap text-text-secondary`}>
                    {activityIso ? (
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        {emailIntel && c.lastActivityType === "email" ? (
                          <Mail className="h-3.5 w-3.5" aria-label="Email" />
                        ) : emailIntel && c.lastActivityType === "meeting" ? (
                          <Video className="h-3.5 w-3.5" aria-label="Meeting" />
                        ) : null}
                        {dateFmt.format(new Date(activityIso))}
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className={`${TD} w-10`}>
                    <Link
                      href={href}
                      aria-label={`Open ${c.clientName}`}
                      className="inline-flex rounded-[6px] p-1 text-text-muted hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
