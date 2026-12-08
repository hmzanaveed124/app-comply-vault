import { db } from "~/server/db";
import type {
  CockpitBundleDto,
  CockpitMetricsDto,
  RecordHandlingLinkDto,
} from "~/lib/firm-profile-types";
import { getOrCreateSamplingConfig } from "~/server/supervision/service";
import {
  mapDisclosureCategoryDto,
  mapFirmProfileDto,
  mapFirmProfileVersionDto,
  mapScheduleDto,
  mapSuppressionLogDto,
} from "./map-dtos";

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

export async function getCockpitMetrics(
  workspaceId: string,
  categories: { checkConfigured: boolean }[],
  publishedVersionNumber: number,
): Promise<CockpitMetricsDto> {
  const since = new Date(Date.now() - THIRTY_DAYS_MS);

  const [meetingsReviewed30d, flagsTotal30d] = await Promise.all([
    db.meeting.count({
      where: {
        workspaceId,
        OR: [
          { cmReviewedAt: { gte: since } },
          { ccoSignedOffAt: { gte: since } },
          { finalizedAt: { gte: since } },
        ],
      },
    }),
    db.flag.count({
      where: { workspaceId, createdAt: { gte: since } },
    }),
  ]);

  const configuredCheckCount = categories.filter((c) => c.checkConfigured).length;

  return {
    meetingsReviewed30d,
    flagsTotal30d,
    hasMeetingsReviewed30d: meetingsReviewed30d > 0,
    configuredCheckCount,
    publishedCheckCount:
      publishedVersionNumber > 0 ? configuredCheckCount : 0,
  };
}

export async function getFirmProfileBundle(
  workspaceId: string,
  logLimit = 50,
): Promise<CockpitBundleDto> {
  const [workspace, profile] = await Promise.all([
    db.workspace.findUnique({
      where: { id: workspaceId },
      select: {
        name: true,
        retentionYears: true,
        fiscalTimezone: true,
        legalHold: true,
        mediaPosture: true,
      },
    }),
    db.firmProfile.findFirst({
      where: { workspaceId, deletedAt: null },
      include: {
        disclosureCategories: { orderBy: { slug: "asc" } },
        suppressionLogs: {
          orderBy: { createdAt: "desc" },
          take: logLimit,
        },
        versions: {
          orderBy: { approvedAt: "desc" },
          take: 25,
        },
        reviewSchedule: true,
      },
    }),
  ]);

  const recordHandling: RecordHandlingLinkDto = {
    retentionYears: workspace?.retentionYears ?? 5,
    fiscalTimezone: workspace?.fiscalTimezone ?? "America/New_York",
    legalHold: workspace?.legalHold ?? false,
    mediaPosture: workspace?.mediaPosture ?? null,
    settingsHref: "/settings",
    mediaPostureHref: "/settings/media-posture",
  };

  if (!profile) {
    return {
      profile: null,
      categories: [],
      suppressionLog: [],
      metrics: {
        meetingsReviewed30d: 0,
        flagsTotal30d: 0,
        hasMeetingsReviewed30d: false,
        configuredCheckCount: 0,
        publishedCheckCount: 0,
      },
      workspaceName: workspace?.name ?? "Workspace",
      invalidatedApprovalAt: null,
      versions: [],
      schedule: mapScheduleDto(null, null),
      recordHandling,
    };
  }

  const categories = profile.disclosureCategories.map(mapDisclosureCategoryDto);
  const metrics = await getCockpitMetrics(
    workspaceId,
    categories,
    profile.publishedVersionNumber,
  );

  const lastApproved = profile.versions.find((v) => v.versionType === "APPROVED");
  const invalidatedApprovalAt =
    lastApproved && profile.approvedAt == null
      ? lastApproved.approvedAt.toISOString()
      : null;

  const profileDto = mapFirmProfileDto(profile);
  if (lastApproved && profile.approvedAt == null) {
    profileDto.needsReapproval = true;
  }

  let sampling: Awaited<ReturnType<typeof getOrCreateSamplingConfig>> | null =
    null;
  try {
    sampling = await getOrCreateSamplingConfig(db, workspaceId);
  } catch {
    sampling = null;
  }

  return {
    profile: profileDto,
    categories,
    suppressionLog: profile.suppressionLogs.map(mapSuppressionLogDto),
    metrics,
    workspaceName: workspace?.name ?? "Workspace",
    invalidatedApprovalAt,
    versions: profile.versions.map(mapFirmProfileVersionDto),
    schedule: mapScheduleDto(
      profile.reviewSchedule,
      sampling
        ? {
            randomPercentage: sampling.randomPercentage,
            adviserRiskEnabled: sampling.adviserRiskEnabled,
            newAdviserEnabled: sampling.newAdviserEnabled,
            timeSinceLastReviewEnabled: sampling.timeSinceLastReviewEnabled,
            manualSelectionEnabled: sampling.manualSelectionEnabled,
          }
        : null,
    ),
    recordHandling,
  };
}
