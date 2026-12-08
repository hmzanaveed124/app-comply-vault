import { getCategoryBySlug } from "~/lib/disclosure-categories";
import { db } from "~/server/db";

export class ApproveProfileError extends Error {
  constructor(message: string) {
    super(message);
  }
}

export async function approveFirmProfile(params: {
  workspaceId: string;
  firmProfileId: string;
  userId: string;
  changeRationale?: string;
}): Promise<{
  success: true;
  approvedAt: string;
  versionId: string;
  versionNumber: number;
}> {
  const profile = await db.firmProfile.findFirst({
    where: {
      id: params.firmProfileId,
      workspaceId: params.workspaceId,
      deletedAt: null,
      status: "ACTIVE",
    },
    include: {
      disclosureCategories: true,
      reviewSchedule: true,
    },
  });

  if (!profile) {
    throw new ApproveProfileError("Firm profile not found or not active");
  }

  const rationale = params.changeRationale?.trim() ?? "";
  if (rationale.length < 10) {
    throw new ApproveProfileError(
      "Change rationale is required (at least 10 characters).",
    );
  }

  const nextVersionNumber = profile.publishedVersionNumber + 1;

  const snapshot = {
    versionNumber: nextVersionNumber,
    changeRationale: rationale,
    context: {
      businessActivities: profile.businessActivities,
      registrationJurisdiction: profile.registrationJurisdiction,
      adviserRoles: profile.adviserRoles,
      compensationArrangements: profile.compensationArrangements,
      clientTypes: profile.clientTypes,
      interactionTypes: profile.interactionTypes,
      contextStatus: profile.contextStatus,
    },
    schedule: profile.reviewSchedule
      ? {
          cadence: profile.reviewSchedule.cadence,
          timezone: profile.reviewSchedule.timezone,
          preferScheduledReview: profile.reviewSchedule.preferScheduledReview,
          reviewerUserIds: profile.reviewSchedule.reviewerUserIds,
        }
      : null,
    categories: profile.disclosureCategories.map((c) => ({
      slug: c.slug,
      displayName: getCategoryBySlug(c.slug)?.displayName ?? c.slug,
      status: c.status,
      suppressionEvidence: c.suppressionEvidence,
      controlConfig: c.controlConfig,
      advItemRef: c.advItemRef,
    })),
    approvedAt: new Date().toISOString(),
  };

  const approvedAt = new Date();

  const version = await db.$transaction(async (tx) => {
    const approval = await tx.firmProfile.updateMany({
      where: { id: profile.id, updatedAt: profile.updatedAt },
      data: {
        approvedAt,
        approvedByUserId: params.userId,
        publishedVersionNumber: nextVersionNumber,
      },
    });

    if (approval.count !== 1)
      throw new ApproveProfileError(
        "The profile changed during approval. Refresh and review the current controls.",
      );

    await tx.firmProfileVersion.updateMany({
      where: {
        firmProfileId: profile.id,
        versionType: "APPROVED",
        supersededAt: null,
      },
      data: { supersededAt: approvedAt },
    });

    const created = await tx.firmProfileVersion.create({
      data: {
        firmProfileId: profile.id,
        workspaceId: params.workspaceId,
        versionType: "APPROVED",
        versionNumber: nextVersionNumber,
        changeRationale: rationale,
        approvedByUserId: params.userId,
        approvedAt,
        snapshot,
      },
    });

    await tx.auditEvent.create({
      data: {
        workspaceId: params.workspaceId,
        userId: params.userId,
        action: "PLAYBOOK_VERSION_APPROVED",
        resourceType: "firm_profile",
        resourceId: profile.id,
        metadata: {
          versionId: created.id,
          versionNumber: nextVersionNumber,
          snapshotCategoryCount: snapshot.categories.length,
          changeRationaleLength: rationale.length,
        },
      },
    });

    await tx.auditEvent.create({
      data: {
        workspaceId: params.workspaceId,
        userId: params.userId,
        action: "FIRM_PROFILE_APPROVED",
        resourceType: "firm_profile",
        resourceId: profile.id,
        metadata: {
          versionId: created.id,
          versionNumber: nextVersionNumber,
          snapshotCategoryCount: snapshot.categories.length,
        },
      },
    });

    return created;
  });

  return {
    success: true,
    approvedAt: approvedAt.toISOString(),
    versionId: version.id,
    versionNumber: nextVersionNumber,
  };
}
