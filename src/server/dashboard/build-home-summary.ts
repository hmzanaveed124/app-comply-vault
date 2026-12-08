import "server-only";

import type { PrismaClient } from "../../../generated/prisma";
import {
  DASHBOARD_RANGE_META,
  type DashboardRange,
  type HomeSummary,
} from "~/lib/dashboard-types";
import { getSupervisionSummary } from "~/server/supervision/service";
import { listPriorityInbox } from "~/server/supervision/inbox";
import { listAuthorisedFirmWorkspaceIds } from "~/server/supervision/portfolio";
import { toDateOnly } from "~/server/supervision/filters";
import { resolveStatusLabel, resolveUiStatus } from "~/server/dashboard/build-dashboard-summary";
import { countOverdue } from "~/lib/home-briefing";

const DAY_MS = 24 * 60 * 60 * 1000;
const OPEN_FLAG_STATUSES = ["OPEN", "IN_REMEDIATION", "PENDING_VERIFICATION"] as const;
export const HOME_QUEUE_LIMIT = 6;
export const HOME_RECENT_LIMIT = 5;

/** Runs one section; a failure yields `null` so the UI reports it rather than showing zero. */
async function section<T>(name: string, run: () => Promise<T>): Promise<T | null> {
  try {
    return await run();
  } catch (err) {
    // Section name only — never log record content or client identifiers.
    console.error(`[home] section "${name}" failed`, err instanceof Error ? err.name : "unknown");
    return null;
  }
}

export async function buildHomeSummary(
  db: PrismaClient,
  args: { workspaceId: string; userId: string; range: DashboardRange; now?: Date },
): Promise<HomeSummary> {
  const { workspaceId, userId, range } = args;
  const now = args.now ?? new Date();
  const meta = DASHBOARD_RANGE_META[range];
  const periodStart = new Date(now.getTime() - meta.days * DAY_MS);
  const inPeriod = { gte: periodStart, lte: now };
  const current = { workspaceId, supersededById: null };

  const authorised = await section("authorisation", () =>
    listAuthorisedFirmWorkspaceIds(db, userId, workspaceId),
  );
  const canSupervise = (authorised?.length ?? 0) > 0;

  const [
    totalMeetings,
    supervision,
    queue,
    openRemediation,
    drafts,
    processing,
    lastProcessedAt,
    evidence,
    recent,
  ] = await Promise.all([
    section("total-meetings", () => db.meeting.count({ where: { workspaceId } })),
    section("supervision-summary", () =>
      getSupervisionSummary(db, workspaceId, { dateFrom: periodStart, dateTo: now }),
    ),
    canSupervise
      ? section("queue", async () => {
          const inbox = await listPriorityInbox(db, {
            userId,
            filters: {
              dateFrom: toDateOnly(periodStart),
              dateTo: toDateOnly(now),
              firmId: workspaceId,
            },
            tab: "escalated",
          });
          return {
            items: inbox.findings.slice(0, HOME_QUEUE_LIMIT),
            total: inbox.findings.length,
            ...countOverdue(inbox.findings, now),
          };
        })
      : Promise.resolve(null),
    section("open-remediation", () =>
      db.actionItem.count({
        where: {
          status: { in: ["OPEN", "IN_PROGRESS"] },
          resolution: { workspaceId, flag: { workspaceId } },
        },
      }),
    ),
    section("drafts", async () => {
      const where = { workspaceId, status: { in: ["DRAFT_READY" as const, "DRAFT" as const] } };
      const [total, rows] = await Promise.all([
        db.meeting.count({ where }),
        db.meeting.findMany({
          where,
          select: {
            id: true,
            clientName: true,
            meetingType: true,
            meetingDate: true,
            status: true,
            draftReadyAt: true,
          },
          orderBy: [{ draftReadyAt: "asc" }, { meetingDate: "asc" }],
          take: HOME_QUEUE_LIMIT,
        }),
      ]);
      return {
        total,
        items: rows.map((m) => ({
          id: m.id,
          clientName: m.clientName,
          meetingType: m.meetingType,
          date: m.meetingDate.toISOString(),
          statusLabel: m.status === "DRAFT_READY" ? "Ready to certify" : "Draft",
          draftReadyAt: m.draftReadyAt?.toISOString() ?? null,
        })),
      };
    }),
    section("processing", async () => {
      const [inProgress, failed] = await Promise.all([
        db.meeting.count({
          where: { workspaceId, status: { in: ["UPLOADING", "PROCESSING"] } },
        }),
        db.meeting.count({
          where: { workspaceId, supervisoryOutcome: "HELD", heldReason: "PROCESSING_FAILED" },
        }),
      ]);
      return { inProgress, failed };
    }),
    section("last-processed", async () => {
      const [meeting, thread] = await Promise.all([
        db.meeting.aggregate({ where: { workspaceId }, _max: { processedAt: true } }),
        db.communicationThread.aggregate({
          where: { workspaceId, deletedAt: null },
          _max: { processedAt: true },
        }),
      ]);
      const times = [meeting._max.processedAt, thread._max.processedAt].filter(
        (d): d is Date => d instanceof Date,
      );
      if (times.length === 0) return null;
      return new Date(Math.max(...times.map((d) => d.getTime()))).toISOString();
    }),
    section("evidence", async () => {
      const base = { ...current, meetingDate: inPeriod };
      const [meetingsInPeriod, finalised, awaitingSignOff, inDraftOrReview, notYetProcessed, finalisedWithOpenFinding] =
        await Promise.all([
          db.meeting.count({ where: base }),
          db.meeting.count({ where: { ...base, status: "FINALIZED" } }),
          db.meeting.count({
            where: { ...base, status: { in: ["CM_REVIEWED", "CCO_SIGNED_OFF"] } },
          }),
          db.meeting.count({
            where: { ...base, status: { in: ["DRAFT_READY", "DRAFT", "ADVISOR_CERTIFIED"] } },
          }),
          db.meeting.count({ where: { ...base, status: { in: ["UPLOADING", "PROCESSING"] } } }),
          db.meeting.count({
            where: {
              ...base,
              status: "FINALIZED",
              flags: { some: { status: { in: [...OPEN_FLAG_STATUSES] } } },
            },
          }),
        ]);
      return {
        meetingsInPeriod,
        finalised,
        awaitingSignOff,
        inDraftOrReview,
        notYetProcessed,
        finalisedWithOpenFinding,
      };
    }),
    section("recent", async () => {
      const rows = await db.meeting.findMany({
        where: { workspaceId },
        select: {
          id: true,
          clientName: true,
          meetingType: true,
          meetingDate: true,
          status: true,
          supersededById: true,
          supersedesId: true,
          flags: { where: { status: { in: [...OPEN_FLAG_STATUSES] } }, select: { id: true } },
        },
        orderBy: [{ meetingDate: "desc" }, { createdAt: "desc" }],
        take: HOME_RECENT_LIMIT,
      });
      return rows.map((m) => {
        const ui = resolveUiStatus(m.status, m.flags.length);
        return {
          id: m.id,
          clientName: m.clientName,
          meetingType: m.meetingType,
          date: m.meetingDate.toISOString(),
          status: ui,
          statusLabel: resolveStatusLabel(m.status, ui),
          rawStatus: m.status,
          openFlags: m.flags.length,
          processed: m.status !== "UPLOADING" && m.status !== "PROCESSING",
          supersededById: m.supersededById,
          supersedesId: m.supersedesId,
        };
      });
    }),
  ]);

  return {
    range,
    rangeLabel: meta.label,
    periodStart: periodStart.toISOString(),
    generatedAt: now.toISOString(),
    workspaceId,
    canSupervise,
    totalMeetings,
    interactionsProcessed: supervision?.counts.totalProcessed ?? null,
    queue,
    openRemediation,
    drafts,
    processing,
    lastProcessedAt,
    evidence,
    recent,
  };
}
