import { describe, expect, it } from "vitest";
import type { HomeSummary } from "~/lib/dashboard-types";
import { buildBriefing, countOverdue, inboxHref } from "~/lib/home-briefing";

const NOW = new Date("2026-11-29T12:00:00.000Z");

function summary(overrides: Partial<HomeSummary> = {}): HomeSummary {
  return {
    range: "90d",
    rangeLabel: "Last 90 days",
    periodStart: "2026-08-31T12:00:00.000Z",
    generatedAt: NOW.toISOString(),
    workspaceId: "firm-1",
    canSupervise: true,
    totalMeetings: 40,
    interactionsProcessed: 32,
    queue: { items: [], total: 0, overdue: 0, withDueDate: 0 },
    openRemediation: 0,
    drafts: { items: [], total: 0 },
    processing: { inProgress: 0, failed: 0 },
    lastProcessedAt: NOW.toISOString(),
    evidence: null,
    recent: [],
    ...overrides,
  };
}

describe("countOverdue", () => {
  it("counts only items with a due date that has passed", () => {
    const result = countOverdue(
      [
        { dueAt: "2026-11-28T00:00:00.000Z" },
        { dueAt: "2026-12-01T00:00:00.000Z" },
        { dueAt: null },
      ],
      NOW,
    );
    expect(result).toEqual({ overdue: 1, withDueDate: 2 });
  });

  it("never treats a missing due date as overdue (no invented SLA)", () => {
    expect(countOverdue([{ dueAt: null }, { dueAt: null }], NOW)).toEqual({
      overdue: 0,
      withDueDate: 0,
    });
  });
});

describe("buildBriefing", () => {
  it("leads supervisors with Start review when findings are waiting, linking to the firm-scoped queue", () => {
    const b = buildBriefing(
      summary({ queue: { items: [], total: 3, overdue: 1, withDueDate: 2 }, openRemediation: 5 }),
    );
    expect(b.kind).toBe("review");
    expect(b.primary).toEqual({ label: "Start review", href: inboxHref("firm-1", "escalated") });
    expect(b.facts).toContain("3 findings awaiting review");
    expect(b.facts).toContain("5 remediation tasks open");
    expect(b.facts.join(" ")).not.toMatch(/\b8\b/);
    expect(b.alerts[0]).toMatchObject({ tone: "warning" });
    expect(b.alerts[0]?.text).toMatch(/due date set on the record/);
    expect(b.alerts[0]?.text).not.toMatch(/SLA/);
  });

  it("scopes processed counts to the stated period", () => {
    const b = buildBriefing(summary({ queue: { items: [], total: 1, overdue: 0, withDueDate: 0 } }));
    expect(b.facts[0]).toBe("32 interactions processed (last 90 days)");
  });

  it("points at other outstanding work when the queue is empty", () => {
    expect(buildBriefing(summary({ drafts: { items: [], total: 2 } })).primary.label).toBe(
      "Certify drafts",
    );
    expect(buildBriefing(summary({ openRemediation: 4 })).primary).toEqual({
      label: "Track remediation",
      href: inboxHref("firm-1", "remediation"),
    });
  });

  it("does not imply full coverage when nothing is outstanding", () => {
    const b = buildBriefing(summary());
    expect(b.kind).toBe("clear");
    expect(b.facts.join(" ")).toMatch(/doesn't establish review coverage/);
  });

  it("prompts setup when there are no meetings", () => {
    const b = buildBriefing(summary({ totalMeetings: 0, interactionsProcessed: 0 }));
    expect(b.kind).toBe("setup");
    expect(b.primary.href).toBe("/upload");
  });

  it("reports a failure instead of zeros when the queue couldn't load", () => {
    const b = buildBriefing(summary({ queue: null }));
    expect(b.kind).toBe("failure");
    expect(b.facts.join(" ")).not.toMatch(/\b0 findings\b/);
  });

  it("surfaces failed processing with a link to held meetings", () => {
    const b = buildBriefing(summary({ processing: { inProgress: 0, failed: 2 } }));
    expect(b.alerts).toContainEqual(
      expect.objectContaining({
        tone: "danger",
        action: { label: "View held meetings", href: "/interaction-log?outcome=HELD" },
      }),
    );
  });

  it("gives advisors a drafts-first briefing without supervisory counts", () => {
    const b = buildBriefing(
      summary({ canSupervise: false, queue: null, drafts: { items: [], total: 1 } }),
    );
    expect(b.kind).toBe("outstanding");
    expect(b.headline).toBe("1 meeting draft is ready for you.");
    expect(b.facts.some((f) => f.includes("awaiting review"))).toBe(false);
  });
});
