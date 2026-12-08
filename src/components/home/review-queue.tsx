"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import { Drawer } from "antd";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowUpRight,
  ChevronRight,
  Clock,
  Mail,
  Video,
  X,
} from "lucide-react";
import type { HomeDraftItem, HomeQueueItem } from "~/lib/dashboard-types";
import { SUPERVISION_FILTER_LABELS } from "~/server/supervision/filters";
import { AskAboutRecordButton } from "~/components/assistant/ask-entry";
import { useMediaQuery } from "~/hooks/use-media-query";
import { cn } from "~/lib/utils";

const DAY_MS = 24 * 60 * 60 * 1000;
const dateFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });

function controlLabel(control: string): string {
  const labels: Record<string, string> = SUPERVISION_FILTER_LABELS.control;
  return labels[control] ?? control.replace(/_/g, " ").toLowerCase();
}

function dueInfo(dueAt: string | null, now: number): { text: string; overdue: boolean } | null {
  if (!dueAt) return null;
  const due = new Date(dueAt).getTime();
  const overdue = due < now;
  return {
    text: overdue ? `Past due · ${dateFmt.format(due)}` : `Due ${dateFmt.format(due)}`,
    overdue,
  };
}

function ageText(iso: string | null, now: number): string | null {
  if (!iso) return null;
  const days = Math.floor((now - new Date(iso).getTime()) / DAY_MS);
  if (days <= 0) return "Escalated today";
  return `Escalated ${days} day${days === 1 ? "" : "s"} ago`;
}

function StatusChip({ status }: { status: HomeQueueItem["status"] }): React.JSX.Element {
  return (
    <span className="inline-flex items-center rounded-full border border-surface-border bg-surface-muted px-2 py-0.5 text-[11.5px] font-medium text-text-secondary">
      {SUPERVISION_FILTER_LABELS.findingStatus[status]}
    </span>
  );
}

type FindingDetailProps = {
  finding: HomeQueueItem;
  now: number;
  onClose: () => void;
  headingRef?: React.RefObject<HTMLHeadingElement | null>;
  variant: "pane" | "drawer";
};

function FindingDetail({
  finding,
  now,
  onClose,
  headingRef,
  variant,
}: FindingDetailProps): React.JSX.Element {
  const due = dueInfo(finding.dueAt, now);
  const facts: Array<[string, React.ReactNode]> = [
    ["Client", finding.clientName ?? "Not attributed"],
    ["Adviser", finding.adviserName ?? "—"],
    ["Control", controlLabel(finding.primaryControl)],
    ["Policy mapping", finding.policyMappingCode || "—"],
    ["Status", SUPERVISION_FILTER_LABELS.findingStatus[finding.status]],
    ["Owner", finding.ownerName ?? "Unassigned"],
    ["Due", due ? due.text : "No due date set"],
    ["Escalated", finding.escalatedAt ? dateFmt.format(new Date(finding.escalatedAt)) : "—"],
    [
      "Source",
      finding.channels.map((c) => (c === "MEETING" ? "Meeting" : "Email thread")).join(" + "),
    ],
    ["Evidence items", finding.evidenceCount],
  ];

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-start gap-2 border-b border-surface-border px-5 py-4">
        {variant === "drawer" ? (
          <button
            type="button"
            onClick={onClose}
            className="cv-transition -ml-1 mt-0.5 inline-flex items-center gap-1 rounded-[8px] px-1.5 py-1 text-[13px] font-medium text-selected-text hover:bg-selected focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to queue
          </button>
        ) : null}
        <div className={cn("min-w-0 flex-1", variant === "drawer" && "hidden")}>
          <p className="text-[12px] font-medium text-text-secondary">Selected finding</p>
        </div>
        {variant === "pane" ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close finding details"
            className="cv-transition rounded-[8px] p-1.5 text-text-secondary hover:bg-surface-muted hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        ) : null}
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        <h3
          ref={headingRef}
          tabIndex={-1}
          className="text-[17px] font-semibold leading-snug text-text-primary outline-none"
        >
          {finding.title}
        </h3>
        {due?.overdue ? (
          <p className="flex items-center gap-1.5 text-[13px] font-medium text-warning-text">
            <AlertTriangle className="h-4 w-4" aria-hidden />
            {due.text}
          </p>
        ) : null}
        <p className="text-[14px] leading-relaxed text-text-primary">{finding.escalationReason}</p>
        <p className="rounded-[10px] bg-briefing px-3 py-2 text-[12.5px] leading-relaxed text-selected-text">
          ComplyVault identified evidence for human supervisory review. It has not determined
          that a violation occurred.
        </p>
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
          {facts.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-[12px] text-text-secondary">{label}</dt>
              <dd className="mt-0.5 break-words text-[13.5px] text-text-primary">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="space-y-2 border-t border-surface-border px-5 py-4">
        <div className="flex flex-wrap gap-2">
          <Link
            href={finding.href}
            className="cv-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] bg-brand px-3.5 text-[13.5px] font-semibold text-white hover:bg-brand-mid focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Open finding
            <ArrowUpRight className="h-4 w-4" aria-hidden />
          </Link>
          {finding.sourceHref ? (
            <Link
              href={finding.sourceHref}
              className="cv-transition inline-flex h-9 items-center gap-1.5 rounded-[8px] border border-surface-border bg-surface-card px-3.5 text-[13.5px] font-medium text-text-primary hover:border-brand/35 hover:bg-selected focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {finding.meetingId ? (
                <Video className="h-4 w-4" aria-hidden />
              ) : (
                <Mail className="h-4 w-4" aria-hidden />
              )}
              Open source evidence
            </Link>
          ) : null}
          {finding.meetingId ? (
            <AskAboutRecordButton
              className="h-9"
              label="Ask about the source"
              context={{
                kind: "meeting",
                meetingId: finding.meetingId,
                origin: "Source of finding",
                label: finding.clientName ?? finding.title,
              }}
            />
          ) : null}
        </div>
        <p className="text-[12px] text-text-secondary">
          Dispositions and remediation are recorded on the finding&apos;s source record, with
          the existing confirmations and audit logging.
        </p>
      </div>
    </div>
  );
}

type ReviewQueueProps = {
  items: HomeQueueItem[];
  total: number;
  inboxHref: string;
  /** Rendered beside the queue when nothing is selected (wide screens). */
  aside: React.ReactNode;
};

export function ReviewQueue({ items, total, inboxHref, aside }: ReviewQueueProps): React.JSX.Element {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isDesktop = useMediaQuery("(min-width: 1024px)");
  const selectedId = searchParams.get("finding");
  const selected = items.find((f) => f.id === selectedId) ?? null;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const rowRefs = useRef(new Map<string, HTMLButtonElement>());
  const lastSelectedRef = useRef<string | null>(null);
  const userSelectedRef = useRef(false);
  const now = Date.now();

  const setSelected = useCallback(
    (id: string | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (id) params.set("finding", id);
      else params.delete("finding");
      const query = params.toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  useEffect(() => {
    if (selected && userSelectedRef.current && isDesktop) {
      headingRef.current?.focus({ preventScroll: true });
    }
    if (selected) lastSelectedRef.current = selected.id;
  }, [selected, isDesktop]);

  const close = (): void => {
    const id = lastSelectedRef.current;
    setSelected(null);
    if (id) requestAnimationFrame(() => rowRefs.current.get(id)?.focus());
  };

  const showPane = Boolean(selected) && isDesktop !== false;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(320px,380px)]">
      <section
        aria-labelledby="queue-heading"
        className="min-w-0 rounded-card border border-surface-border bg-surface-card"
      >
        <div className="flex items-center justify-between gap-2 px-5 pb-3 pt-4">
          <div>
            <h2 id="queue-heading" className="text-[16px] font-semibold text-text-primary">
              Next actions
            </h2>
            <p className="text-[12px] text-text-secondary">
              Open escalated findings · earliest due date first
            </p>
          </div>
          <Link
            href={inboxHref}
            className="shrink-0 rounded-[4px] text-[13px] font-semibold text-selected-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {total > items.length ? `View all ${total}` : "Open queue"}
          </Link>
        </div>
        {items.length === 0 ? (
          <div className="border-t border-surface-border px-5 py-8 text-center">
            <p className="text-[14px] font-medium text-text-primary">No escalated findings open</p>
            <p className="mx-auto mt-1 max-w-md text-[13px] text-text-secondary">
              An empty queue doesn&apos;t establish review coverage. Daily review shows
              ingestion, sampling and held items.
            </p>
            <Link
              href="/review-session"
              className="mt-3 inline-flex rounded-[4px] text-[13px] font-semibold text-selected-text hover:underline"
            >
              Open daily review
            </Link>
          </div>
        ) : (
          <ul className="divide-y divide-surface-border border-t border-surface-border">
            {items.map((finding) => {
              const due = dueInfo(finding.dueAt, now);
              const age = ageText(finding.escalatedAt, now);
              const active = finding.id === selected?.id;
              return (
                <li key={finding.id}>
                  <button
                    type="button"
                    ref={(el) => {
                      if (el) rowRefs.current.set(finding.id, el);
                      else rowRefs.current.delete(finding.id);
                    }}
                    onClick={() => {
                      userSelectedRef.current = true;
                      setSelected(active ? null : finding.id);
                    }}
                    aria-pressed={active}
                    aria-controls={active ? "finding-detail" : undefined}
                    className={cn(
                      "cv-transition group relative grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-3.5 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
                      active ? "bg-selected" : "hover:bg-surface-muted",
                    )}
                  >
                    {active ? (
                      <span className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-brand" aria-hidden />
                    ) : null}
                    <span className="min-w-0 space-y-1">
                      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[12.5px] text-text-secondary">
                        <span className="font-semibold text-text-primary">
                          {finding.clientName ?? "Not attributed"}
                        </span>
                        <span aria-hidden>·</span>
                        <span>{controlLabel(finding.primaryControl)}</span>
                      </span>
                      <span className="line-clamp-2 block text-[14px] font-medium leading-snug text-text-primary">
                        {finding.title}
                      </span>
                      <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px]">
                        <StatusChip status={finding.status} />
                        {due ? (
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 tabular-nums",
                              due.overdue ? "font-medium text-warning-text" : "text-text-secondary",
                            )}
                          >
                            {due.overdue ? (
                              <AlertTriangle className="h-3.5 w-3.5" aria-hidden />
                            ) : (
                              <Clock className="h-3.5 w-3.5" aria-hidden />
                            )}
                            {due.text}
                          </span>
                        ) : null}
                        {age ? <span className="text-text-secondary">{age}</span> : null}
                      </span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-selected-text">
                      <span className="hidden sm:inline">{active ? "Viewing" : "Review"}</span>
                      <ChevronRight className="h-4 w-4" aria-hidden />
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      <div className="min-w-0 space-y-4">
        {showPane && selected ? (
          <section
            id="finding-detail"
            aria-label="Finding details"
            className="rounded-card border border-surface-border bg-surface-card lg:sticky lg:top-[calc(var(--cv-header-height)+16px)] lg:max-h-[calc(100vh-var(--cv-header-height)-32px)] lg:overflow-hidden"
          >
            <FindingDetail
              finding={selected}
              now={now}
              onClose={close}
              headingRef={headingRef}
              variant="pane"
            />
          </section>
        ) : (
          aside
        )}
      </div>

      {isDesktop === false ? (
        <Drawer
          open={Boolean(selected)}
          onClose={close}
          placement="right"
          size="100vw"
          closable={false}
          title={null}
          focusable={{ trap: true, focusTriggerAfterClose: false }}
          aria-label="Finding details"
          styles={{ body: { padding: 0 }, header: { display: "none" } }}
        >
          {selected ? (
            <FindingDetail finding={selected} now={now} onClose={close} variant="drawer" />
          ) : null}
        </Drawer>
      ) : null}
    </div>
  );
}

export function DraftsQueue({
  items,
  total,
}: {
  items: HomeDraftItem[];
  total: number;
}): React.JSX.Element {
  return (
    <section
      aria-labelledby="drafts-heading"
      className="min-w-0 rounded-card border border-surface-border bg-surface-card"
    >
      <div className="flex items-center justify-between gap-2 px-5 pb-3 pt-4">
        <div>
          <h2 id="drafts-heading" className="text-[16px] font-semibold text-text-primary">
            Next actions
          </h2>
          <p className="text-[12px] text-text-secondary">Meeting drafts to certify · oldest first</p>
        </div>
        <Link
          href="/review"
          className="shrink-0 rounded-[4px] text-[13px] font-semibold text-selected-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {total > items.length ? `View all ${total}` : "Open drafts"}
        </Link>
      </div>
      {items.length === 0 ? (
        <p className="border-t border-surface-border px-5 py-8 text-center text-[13px] text-text-secondary">
          No drafts are waiting for certification.
        </p>
      ) : (
        <ul className="divide-y divide-surface-border border-t border-surface-border">
          {items.map((d) => (
            <li key={d.id}>
              <Link
                href={`/meetings/${d.id}`}
                className="cv-transition grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-5 py-3.5 hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              >
                <span className="min-w-0">
                  <span className="block truncate text-[14px] font-semibold text-text-primary">
                    {d.clientName}
                  </span>
                  <span className="block truncate text-[12.5px] text-text-secondary">
                    {d.meetingType} · {dateFmt.format(new Date(d.date))} · {d.statusLabel}
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 text-[13px] font-semibold text-selected-text">
                  Certify
                  <ChevronRight className="h-4 w-4" aria-hidden />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
