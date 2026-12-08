import { parseContextualControl } from "~/lib/contextual-control";
import type {
  DisclosureCategory,
  FirmProfile,
  FirmProfileVersion,
  ReviewPlaybookSchedule,
} from "../../../generated/prisma";
import {
  getCategoryBySlug,
  resolveAdvItemRef,
} from "~/lib/disclosure-categories";
import type {
  DisclosureCategoryDto,
  FirmProfileDto,
  FirmProfileVersionDto,
  ReviewPlaybookScheduleDto,
  SuppressionLogEntryDto,
} from "~/lib/firm-profile-types";

export function mapFirmProfileDto(
  profile: FirmProfile & { approvedAt: Date | null },
): FirmProfileDto {
  return {
    id: profile.id,
    workspaceId: profile.workspaceId,
    status: profile.status,
    crdNumber: profile.crdNumber,
    ccoName: profile.ccoName,
    advFilingDate: profile.advFilingDate?.toISOString() ?? null,
    aumUsd: profile.aumUsd?.toString() ?? null,
    advDocumentUrl: profile.advDocumentUrl,
    riskFlags: profile.riskFlags ?? [],
    setupCompletedAt: profile.setupCompletedAt?.toISOString() ?? null,
    approvedAt: profile.approvedAt?.toISOString() ?? null,
    approvedByUserId: profile.approvedByUserId,
    needsReapproval: false,
    publishedVersionNumber: profile.publishedVersionNumber ?? 0,
    context: {
      businessActivities: profile.businessActivities,
      registrationJurisdiction: profile.registrationJurisdiction,
      adviserRoles: profile.adviserRoles,
      compensationArrangements: profile.compensationArrangements,
      clientTypes: profile.clientTypes,
      interactionTypes: profile.interactionTypes,
      contextStatus: profile.contextStatus,
      contextVerifiedAt: profile.contextVerifiedAt?.toISOString() ?? null,
      contextVerifiedByUserId: profile.contextVerifiedByUserId,
      contextNotes: profile.contextNotes,
      advDocumentUrl: profile.advDocumentUrl,
      advFilingDate: profile.advFilingDate?.toISOString() ?? null,
    },
  };
}

export function mapDisclosureCategoryDto(
  cat: DisclosureCategory,
): DisclosureCategoryDto {
  const def = getCategoryBySlug(cat.slug);
  const controlConfig = parseContextualControl(cat.controlConfig);
  return {
    slug: cat.slug,
    displayName: def?.displayName ?? cat.slug,
    section: def?.section ?? "core",
    neverSuppress: def?.neverSuppress ?? false,
    status: cat.status,
    suppressionEvidence: cat.suppressionEvidence,
    controlConfig,
    advItemRef: resolveAdvItemRef(cat.advItemRef, cat.slug),
    advPage: cat.advPage,
    description: def?.description ?? "",
    checkConfigured: controlConfig != null,
  };
}

export function mapSuppressionLogDto(entry: {
  id: string;
  categorySlug: string;
  action: "ACTIVATED" | "DEACTIVATED";
  previousStatus: DisclosureCategory["status"] | null;
  newStatus: DisclosureCategory["status"];
  evidenceSnapshot: string | null;
  createdAt: Date;
  meetingId: string | null;
}): SuppressionLogEntryDto {
  const def = getCategoryBySlug(entry.categorySlug);
  return {
    id: entry.id,
    categorySlug: entry.categorySlug,
    categoryDisplayName: def?.displayName ?? entry.categorySlug,
    action: entry.action,
    previousStatus: entry.previousStatus,
    newStatus: entry.newStatus,
    evidenceSnapshot: entry.evidenceSnapshot,
    createdAt: entry.createdAt.toISOString(),
    meetingId: entry.meetingId,
    isLegacySuppression: true,
  };
}

export function mapFirmProfileVersionDto(
  version: FirmProfileVersion,
): FirmProfileVersionDto {
  const snapshot = version.snapshot as {
    categories?: Array<{ controlConfig?: unknown }>;
  };
  const categories = snapshot.categories ?? [];
  return {
    id: version.id,
    versionType: version.versionType,
    versionNumber: version.versionNumber,
    changeRationale: version.changeRationale,
    supersededAt: version.supersededAt?.toISOString() ?? null,
    approvedAt: version.approvedAt.toISOString(),
    approvedByUserId: version.approvedByUserId,
    snapshotSummary: {
      categoryCount: categories.length,
      configuredCheckCount: categories.filter((c) => c.controlConfig != null)
        .length,
    },
  };
}

export function mapScheduleDto(
  schedule: ReviewPlaybookSchedule | null,
  sampling: ReviewPlaybookScheduleDto["sampling"],
): ReviewPlaybookScheduleDto {
  return {
    id: schedule?.id ?? null,
    cadence: schedule?.cadence ?? "DAILY",
    timezone: schedule?.timezone ?? "America/New_York",
    reviewerUserIds: schedule?.reviewerUserIds ?? [],
    notes: schedule?.notes ?? null,
    preferScheduledReview: schedule?.preferScheduledReview ?? true,
    schedulerBackendAvailable: false,
    sampling,
    updatedAt: schedule?.updatedAt?.toISOString() ?? null,
  };
}
