import { z } from "zod";
import { db } from "~/server/db";
import { mapFirmProfileDto } from "./map-dtos";

export const playbookContextSchema = z.object({
  businessActivities: z.string().trim().max(5000).nullable().optional(),
  registrationJurisdiction: z.string().trim().max(200).nullable().optional(),
  adviserRoles: z.string().trim().max(2000).nullable().optional(),
  compensationArrangements: z.string().trim().max(5000).nullable().optional(),
  clientTypes: z.string().trim().max(2000).nullable().optional(),
  interactionTypes: z.string().trim().max(2000).nullable().optional(),
  contextNotes: z.string().trim().max(5000).nullable().optional(),
  contextStatus: z
    .enum(["UNKNOWN", "DRAFT", "VERIFIED", "STALE", "UNAVAILABLE"])
    .optional(),
  markVerified: z.boolean().optional(),
});

export type PlaybookContextInput = z.infer<typeof playbookContextSchema>;

export async function updatePlaybookContext(params: {
  workspaceId: string;
  userId: string;
  input: PlaybookContextInput;
}): Promise<{ success: true; data: ReturnType<typeof mapFirmProfileDto> }> {
  const profile = await db.firmProfile.findFirst({
    where: { workspaceId: params.workspaceId, deletedAt: null },
  });
  if (!profile) {
    throw new Error("Firm profile not found");
  }

  const markVerified = params.input.markVerified === true;
  const nextStatus =
    params.input.contextStatus ??
    (markVerified ? "VERIFIED" : profile.contextStatus);

  const updated = await db.$transaction(async (tx) => {
    const row = await tx.firmProfile.update({
      where: { id: profile.id },
      data: {
        businessActivities:
          params.input.businessActivities !== undefined
            ? params.input.businessActivities
            : profile.businessActivities,
        registrationJurisdiction:
          params.input.registrationJurisdiction !== undefined
            ? params.input.registrationJurisdiction
            : profile.registrationJurisdiction,
        adviserRoles:
          params.input.adviserRoles !== undefined
            ? params.input.adviserRoles
            : profile.adviserRoles,
        compensationArrangements:
          params.input.compensationArrangements !== undefined
            ? params.input.compensationArrangements
            : profile.compensationArrangements,
        clientTypes:
          params.input.clientTypes !== undefined
            ? params.input.clientTypes
            : profile.clientTypes,
        interactionTypes:
          params.input.interactionTypes !== undefined
            ? params.input.interactionTypes
            : profile.interactionTypes,
        contextNotes:
          params.input.contextNotes !== undefined
            ? params.input.contextNotes
            : profile.contextNotes,
        contextStatus: nextStatus,
        ...(markVerified
          ? {
              contextVerifiedAt: new Date(),
              contextVerifiedByUserId: params.userId,
            }
          : {}),
        // Context edits invalidate current approval until re-approved.
        approvedAt: null,
      },
    });

    await tx.auditEvent.create({
      data: {
        workspaceId: params.workspaceId,
        userId: params.userId,
        action: "PLAYBOOK_CONTEXT_UPDATED",
        resourceType: "firm_profile",
        resourceId: profile.id,
        metadata: {
          contextStatus: nextStatus,
          markVerified,
          fieldsUpdated: Object.keys(params.input),
        },
      },
    });

    return row;
  });

  return { success: true, data: mapFirmProfileDto(updated) };
}
