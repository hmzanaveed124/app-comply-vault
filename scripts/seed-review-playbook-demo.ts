/**
 * DEMO ONLY — local fictional Review Playbook walkthrough fixture.
 * Label: [DEMO] Review Playbook walkthrough
 *
 * Usage:
 *   npx tsx scripts/seed-review-playbook-demo.ts --workspaceId=<id> --confirm
 *
 * Creates / updates structured checks and publishes v1 for an existing ACTIVE
 * firm profile. Does not touch production remote DBs — run only against local.
 */
import { db } from "../src/server/db";

async function main(): Promise<void> {
  const confirm = process.argv.includes("--confirm");
  const wsArg = process.argv.find((a) => a.startsWith("--workspaceId="));
  const workspaceId = wsArg?.slice("--workspaceId=".length);

  if (!confirm || !workspaceId) {
    console.error(
      "Usage: npx tsx scripts/seed-review-playbook-demo.ts --workspaceId=<id> --confirm",
    );
    process.exit(1);
  }

  const profile = await db.firmProfile.findFirst({
    where: { workspaceId, deletedAt: null, status: "ACTIVE" },
    include: { disclosureCategories: true },
  });
  if (!profile) {
    throw new Error("Active firm profile required for demo seed");
  }

  const insurance = profile.disclosureCategories.find(
    (c) => c.slug === "insurance-comp",
  );
  if (!insurance) {
    throw new Error("insurance-comp category missing");
  }

  const controlConfig = {
    applicability:
      "[DEMO] Available evidence indicates an insurance recommendation or related compensation arrangement for this firm.",
    triggerKeywords: ["annuity", "insurance", "commission"],
    evidenceRequirements:
      "[DEMO] Examine source passage, firm policy on insurance compensation, relevant brochure section, and any delivery record if available.",
    policyBasis: "[DEMO] Firm dual-registration policy §4.2 (fictional)",
    exceptions:
      "[DEMO] General education without a product recommendation — document applicability decision; do not erase prior observations.",
    effectiveDate: "2026-11-01",
    reviewerQuestion:
      "Does the available evidence support the firm's required treatment of this recommendation?",
    missingEvidenceHandling:
      "Request information and keep uncertainty visible. Do not treat missing delivery records as confirmation that disclosure occurred.",
    reviewOwner: "[DEMO] Outsourced CCO desk",
  };

  await db.$transaction(async (tx) => {
    await tx.disclosureCategory.update({
      where: { id: insurance.id },
      data: { controlConfig },
    });

    await tx.firmProfile.update({
      where: { id: profile.id },
      data: {
        businessActivities:
          "[DEMO] Fee-based advisory with affiliated insurance recommendations (fictional).",
        registrationJurisdiction: "[DEMO] SEC-registered",
        adviserRoles: "[DEMO] IAR; some advisers insurance-licensed",
        compensationArrangements:
          "[DEMO] Advisory fees; insurance commissions via affiliate",
        clientTypes: "[DEMO] Retail HNW",
        interactionTypes: "[DEMO] Meetings and email",
        contextStatus: "VERIFIED",
        contextVerifiedAt: new Date(),
        contextNotes:
          "[DEMO] Context for walkthrough only — not a real firm attestation.",
        approvedAt: null,
      },
    });

    await tx.reviewPlaybookSchedule.upsert({
      where: { firmProfileId: profile.id },
      create: {
        firmProfileId: profile.id,
        workspaceId,
        cadence: "WEEKDAYS",
        timezone: "America/New_York",
        preferScheduledReview: true,
        notes: "[DEMO] Prefer overnight / morning batch review",
      },
      update: {
        cadence: "WEEKDAYS",
        preferScheduledReview: true,
        notes: "[DEMO] Prefer overnight / morning batch review",
        deletedAt: null,
      },
    });
  });

  console.log(
    "[DEMO] Seeded insurance-comp check + firm context + schedule preferences.",
  );
  console.log(
    "Next: open /review-playbook → Versions & approvals → publish with rationale,",
  );
  console.log(
    "then use Daily review for observation → decision → follow-up walkthrough.",
  );
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
