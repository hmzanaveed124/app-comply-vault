import type {
  DisclosureCategoryStatus,
  FirmContextStatus,
  FirmProfileStatus,
  FirmProfileVersionType,
  ReviewPlaybookCadence,
} from "../../generated/prisma";

export type FirmContextDto = {
  businessActivities: string | null;
  registrationJurisdiction: string | null;
  adviserRoles: string | null;
  compensationArrangements: string | null;
  clientTypes: string | null;
  interactionTypes: string | null;
  contextStatus: FirmContextStatus;
  contextVerifiedAt: string | null;
  contextVerifiedByUserId: string | null;
  contextNotes: string | null;
  advDocumentUrl: string | null;
  advFilingDate: string | null;
};

export type FirmProfileDto = {
  id: string;
  workspaceId: string;
  status: FirmProfileStatus;
  crdNumber: string | null;
  ccoName: string | null;
  advFilingDate: string | null;
  aumUsd: string | null;
  advDocumentUrl: string | null;
  riskFlags: string[];
  setupCompletedAt: string | null;
  approvedAt: string | null;
  approvedByUserId: string | null;
  needsReapproval: boolean;
  publishedVersionNumber: number;
  context: FirmContextDto;
};

export type DisclosureCategoryDto = {
  slug: string;
  displayName: string;
  section: "core" | "regulatory" | "operational";
  neverSuppress: boolean;
  status: DisclosureCategoryStatus;
  suppressionEvidence: string | null;
  advItemRef: string | null;
  advPage: number | null;
  description: string;
  controlConfig?: import("./contextual-control").ContextualControl | null;
  /** True when a structured review check (controlConfig) is present. */
  checkConfigured: boolean;
};

export type SuppressionLogEntryDto = {
  id: string;
  categorySlug: string;
  categoryDisplayName: string;
  action: "ACTIVATED" | "DEACTIVATED";
  previousStatus: DisclosureCategoryStatus | null;
  newStatus: DisclosureCategoryStatus;
  evidenceSnapshot: string | null;
  createdAt: string;
  meetingId: string | null;
  /** Legacy suppression history — not a human decision disposition. */
  isLegacySuppression: true;
};

export type CockpitMetricsDto = {
  meetingsReviewed30d: number;
  flagsTotal30d: number;
  hasMeetingsReviewed30d: boolean;
  configuredCheckCount: number;
  publishedCheckCount: number;
};

export type FirmProfileVersionDto = {
  id: string;
  versionType: FirmProfileVersionType;
  versionNumber: number | null;
  changeRationale: string | null;
  supersededAt: string | null;
  approvedAt: string;
  approvedByUserId: string | null;
  snapshotSummary: {
    configuredCheckCount: number;
    categoryCount: number;
  };
};

export type ReviewPlaybookScheduleDto = {
  id: string | null;
  cadence: ReviewPlaybookCadence;
  timezone: string;
  reviewerUserIds: string[];
  notes: string | null;
  preferScheduledReview: boolean;
  /**
   * Honest capability flag: schedule preferences are persisted, but a dedicated
   * playbook batch cron is not wired. Ordinary review uses Daily review /
   * meeting processing.
   */
  schedulerBackendAvailable: false;
  sampling: {
    randomPercentage: number;
    adviserRiskEnabled: boolean;
    newAdviserEnabled: boolean;
    timeSinceLastReviewEnabled: boolean;
    manualSelectionEnabled: boolean;
  } | null;
  updatedAt: string | null;
};

export type RecordHandlingLinkDto = {
  retentionYears: number;
  fiscalTimezone: string;
  legalHold: boolean;
  mediaPosture: string | null;
  settingsHref: "/settings";
  mediaPostureHref: "/settings/media-posture";
};

export type CockpitBundleDto = {
  profile: FirmProfileDto | null;
  categories: DisclosureCategoryDto[];
  suppressionLog: SuppressionLogEntryDto[];
  metrics: CockpitMetricsDto;
  workspaceName: string;
  invalidatedApprovalAt: string | null;
  versions: FirmProfileVersionDto[];
  schedule: ReviewPlaybookScheduleDto;
  recordHandling: RecordHandlingLinkDto;
};

export type FirmProfileExportSectionDto = {
  include: boolean;
  warning: string | null;
  versionReference: string | null;
  versionApprovedAt: string | null;
  approvingCcoName: string | null;
  suppressedCategories: Array<{
    slug: string;
    displayName: string;
    evidence: string;
  }>;
  statement: string;
};
