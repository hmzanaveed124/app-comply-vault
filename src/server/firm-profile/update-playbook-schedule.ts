import { z } from "zod";
import { db } from "~/server/db";
import { getOrCreateSamplingConfig, updateSamplingConfig } from "~/server/supervision/service";
import { mapScheduleDto } from "./map-dtos";
import type { ReviewPlaybookScheduleDto } from "~/lib/firm-profile-types";

export const playbookScheduleSchema = z.object({
  cadence: z.enum(["DAILY", "WEEKDAYS", "WEEKLY"]),
  timezone: z.string().trim().min(3).max(80),
  reviewerUserIds: z.array(z.string().trim().min(1)).max(50).optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
  preferScheduledReview: z.boolean().optional(),
  sampling: z
    .object({
      randomPercentage: z.number().int().min(0).max(100).optional(),
      adviserRiskEnabled: z.boolean().optional(),
      newAdviserEnabled: z.boolean().optional(),
      timeSinceLastReviewEnabled: z.boolean().optional(),
      manualSelectionEnabled: z.boolean().optional(),
    })
    .optional(),
});

export type PlaybookScheduleInput = z.infer<typeof playbookScheduleSchema>;

export async function updatePlaybookSchedule(params: {
  workspaceId: string;
  userId: string;
  input: PlaybookScheduleInput;
}): Promise<{ success: true; data: ReviewPlaybookScheduleDto }> {
  const profile = await db.firmProfile.findFirst({
    where: { workspaceId: params.workspaceId, deletedAt: null },
  });
  if (!profile) {
    throw new Error("Firm profile not found");
  }

  const schedule = await db.$transaction(async (tx) => {
    const row = await tx.reviewPlaybookSchedule.upsert({
      where: { firmProfileId: profile.id },
      create: {
        firmProfileId: profile.id,
        workspaceId: params.workspaceId,
        cadence: params.input.cadence,
        timezone: params.input.timezone,
        reviewerUserIds: params.input.reviewerUserIds ?? [],
        notes: params.input.notes ?? null,
        preferScheduledReview: params.input.preferScheduledReview ?? true,
      },
      update: {
        cadence: params.input.cadence,
        timezone: params.input.timezone,
        reviewerUserIds: params.input.reviewerUserIds ?? [],
        notes: params.input.notes ?? null,
        preferScheduledReview: params.input.preferScheduledReview ?? true,
        deletedAt: null,
      },
    });

    await tx.firmProfile.update({
      where: { id: profile.id },
      data: { approvedAt: null },
    });

    await tx.auditEvent.create({
      data: {
        workspaceId: params.workspaceId,
        userId: params.userId,
        action: "PLAYBOOK_SCHEDULE_UPDATED",
        resourceType: "review_playbook_schedule",
        resourceId: row.id,
        metadata: {
          cadence: row.cadence,
          timezone: row.timezone,
          preferScheduledReview: row.preferScheduledReview,
          schedulerBackendAvailable: false,
        },
      },
    });

    return row;
  });

  if (params.input.sampling) {
    await updateSamplingConfig(db, {
      workspaceId: params.workspaceId,
      userId: params.userId,
      patch: params.input.sampling,
    });
  }

  const sampling = await getOrCreateSamplingConfig(db, params.workspaceId);

  return {
    success: true,
    data: mapScheduleDto(schedule, {
      randomPercentage: sampling.randomPercentage,
      adviserRiskEnabled: sampling.adviserRiskEnabled,
      newAdviserEnabled: sampling.newAdviserEnabled,
      timeSinceLastReviewEnabled: sampling.timeSinceLastReviewEnabled,
      manualSelectionEnabled: sampling.manualSelectionEnabled,
    }),
  };
}
