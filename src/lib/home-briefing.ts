import type { HomeSummary } from "~/lib/dashboard-types";

export function countOverdue(
  items: Array<{ dueAt: string | null }>,
  now: Date,
): { overdue: number; withDueDate: number } {
  let overdue = 0;
  let withDueDate = 0;
  for (const item of items) {
    if (!item.dueAt) continue;
    withDueDate += 1;
    if (new Date(item.dueAt).getTime() < now.getTime()) overdue += 1;
  }
  return { overdue, withDueDate };
}

export type BriefingAction = { label: string; href: string };

export type BriefingAlert = {
  tone: "warning" | "danger" | "info";
  text: string;
  action?: BriefingAction;
};

export type Briefing = {
  kind: "failure" | "setup" | "review" | "outstanding" | "processing" | "clear";
  headline: string;
  facts: string[];
  alerts: BriefingAlert[];
  primary: BriefingAction;
  secondary?: BriefingAction;
};

function plural(n: number, one: string, many: string): string {
  return `${n} ${n === 1 ? one : many}`;
}

export function inboxHref(workspaceId: string, tab: "escalated" | "remediation"): string {
  return `/priority-inbox?firm=${encodeURIComponent(workspaceId)}&tab=${tab}`;
}

/**
 * Deterministic, data-bound briefing copy. No model call; every number comes
 * from `HomeSummary`. Findings and remediation tasks can overlap, so they are
 * reported separately and never summed.
 */
export function buildBriefing(s: HomeSummary): Briefing {
  const period = s.rangeLabel.toLowerCase();
  const queueFailed = s.canSupervise && s.queue === null;
  const coreFailed = s.interactionsProcessed === null || s.totalMeetings === null;

  const alerts: BriefingAlert[] = [];
  if (s.processing && s.processing.failed > 0) {
    alerts.push({
      tone: "danger",
      text: `${plural(s.processing.failed, "meeting", "meetings")} failed processing and ${
        s.processing.failed === 1 ? "is" : "are"
      } held, so ${s.processing.failed === 1 ? "it isn't" : "they aren't"} reflected in findings.`,
      action: { label: "View held meetings", href: "/interaction-log?outcome=HELD" },
    });
  }

  if (queueFailed || coreFailed) {
    return {
      kind: "failure",
      headline: "Part of your briefing couldn't be loaded",
      facts: [
        "Counts that failed to load are marked unavailable below rather than shown as zero. Refresh the page, or open the queue directly.",
      ],
      alerts,
      primary: s.canSupervise
        ? { label: "Open daily review", href: "/review-session" }
        : { label: "Open drafts", href: "/review" },
    };
  }

  const processed = s.interactionsProcessed ?? 0;
  const inProgress = s.processing?.inProgress ?? 0;
  const draftTotal = s.drafts?.total ?? 0;
  const remediation = s.openRemediation ?? 0;

  if ((s.totalMeetings ?? 0) === 0 && processed === 0) {
    return {
      kind: inProgress > 0 ? "processing" : "setup",
      headline:
        inProgress > 0
          ? "Your first meetings are being processed"
          : "Upload a meeting to start your review record",
      facts: [
        inProgress > 0
          ? `${plural(inProgress, "meeting is", "meetings are")} processing. Findings appear here once processing finishes.`
          : "ComplyVault turns meeting recordings into reviewable drafts, findings for human review, and exportable evidence.",
      ],
      alerts,
      primary: { label: "Upload meeting", href: "/upload" },
    };
  }

  const facts: string[] = [`${plural(processed, "interaction", "interactions")} processed (${period})`];
  if (s.canSupervise && s.queue) {
    facts.push(`${plural(s.queue.total, "finding", "findings")} awaiting review`);
  }
  if (s.openRemediation !== null && (s.canSupervise || remediation > 0)) {
    facts.push(`${plural(remediation, "remediation task", "remediation tasks")} open`);
  }
  if (draftTotal > 0) {
    facts.push(`${plural(draftTotal, "draft", "drafts")} to certify`);
  }

  if (s.canSupervise && s.queue && s.queue.overdue > 0) {
    alerts.unshift({
      tone: "warning",
      text: `${plural(s.queue.overdue, "finding is", "findings are")} past the review or remediation due date set on the record.`,
    });
  }
  if (inProgress > 0) {
    alerts.push({
      tone: "info",
      text: `${plural(inProgress, "meeting is", "meetings are")} still processing and not yet reflected above.`,
    });
  }

  if (s.canSupervise && s.queue && s.queue.total > 0) {
    return {
      kind: "review",
      headline: "Your review, ready when you are.",
      facts,
      alerts,
      primary: { label: "Start review", href: inboxHref(s.workspaceId, "escalated") },
      secondary: { label: "Open daily review", href: "/review-session" },
    };
  }

  if (draftTotal > 0) {
    return {
      kind: "outstanding",
      headline: s.canSupervise
        ? "No findings are waiting for review."
        : `${plural(draftTotal, "meeting draft is", "meeting drafts are")} ready for you.`,
      facts,
      alerts,
      primary: { label: "Certify drafts", href: "/review" },
      secondary: s.canSupervise ? { label: "Open daily review", href: "/review-session" } : undefined,
    };
  }

  if (s.canSupervise && remediation > 0) {
    return {
      kind: "outstanding",
      headline: "No findings are waiting for review.",
      facts,
      alerts,
      primary: { label: "Track remediation", href: inboxHref(s.workspaceId, "remediation") },
      secondary: { label: "Open daily review", href: "/review-session" },
    };
  }

  if (inProgress > 0) {
    return {
      kind: "processing",
      headline: `${plural(inProgress, "meeting is", "meetings are")} processing`,
      facts,
      alerts: alerts.filter((a) => a.tone !== "info"),
      primary: { label: "View interaction log", href: "/interaction-log" },
    };
  }

  return {
    kind: "clear",
    headline: "Nothing is waiting on you in this workspace.",
    facts: [
      ...facts,
      s.canSupervise
        ? "An empty queue doesn't establish review coverage — daily review shows ingestion and sampling."
        : "New drafts will appear here when meetings finish processing.",
    ],
    alerts,
    primary: s.canSupervise
      ? { label: "Open daily review", href: "/review-session" }
      : { label: "View recent interactions", href: "/interaction-log" },
    secondary: { label: "Upload meeting", href: "/upload" },
  };
}
