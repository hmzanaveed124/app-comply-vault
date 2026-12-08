/**
 * DEMO ONLY — local fictional Review Playbook for an existing ACTIVE firm.
 *
 * The RIACT tenant seed creates the firm profile and does not create review
 * checks or firm context. This script fills both so /review-playbook is
 * walkable. It does not publish a version — approve that in the UI.
 *
 * Usage:
 *   npx tsx scripts/seed-review-playbook-demo.ts --workspaceId=riact-ws-cactus --confirm
 *
 * Re-running replaces context, check instructions, and schedule preferences,
 * and clears the current approval so the draft can be published again.
 * Local databases only.
 */
import { contextualControlSchema, type ContextualControl } from "../src/lib/contextual-control";
import { DISCLOSURE_CATEGORY_CATALOG } from "../src/lib/disclosure-categories";
import { db } from "../src/server/db";
import { buildCategorySeedRows } from "../src/server/firm-profile/seed-categories";

const EFFECTIVE_DATE = "2025-11-01";
const REVIEW_OWNER = "Jordan Keene, outsourced CCO";
const MISSING_EVIDENCE =
  "Request the missing record and keep the gap visible. Do not treat a missing document as proof that the step occurred.";

function check(
  input: Omit<ContextualControl, "effectiveDate" | "reviewOwner" | "missingEvidenceHandling"> &
    Partial<Pick<ContextualControl, "missingEvidenceHandling">>,
): ContextualControl {
  return contextualControlSchema.parse({
    effectiveDate: EFFECTIVE_DATE,
    reviewOwner: REVIEW_OWNER,
    missingEvidenceHandling: MISSING_EVIDENCE,
    ...input,
  });
}

/** Instructions aligned with the Cactus Wren corpus (fees, suitability, rollovers). */
const CHECKS: Record<string, ContextualControl> = {
  "fees-compensation": check({
    applicability:
      "Apply when an interaction discusses advisory fees, billing, a fee tier, or a wrap fee. The seeded corpus includes 1.00% / 0.85% tier questions and wrap-fee breakdowns.",
    triggerKeywords: ["advisory fee", "fee tier", "wrap fee", "billing"],
    evidenceRequirements:
      "The source passage, the signed fee schedule or Item 5 excerpt the adviser relied on, and any written follow-up. A brochure link does not prove the client received or understood the fee.",
    policyBasis: "Form ADV Part 2A Item 5 and the client's signed advisory agreement.",
    exceptions:
      "A scheduling note that mentions a fee discussion but states no rate, tier, or billing practice. Record why it was set aside.",
    reviewerQuestion:
      "Does the available evidence show the fee described matches the documented schedule?",
  }),
  "risk-of-loss": check({
    applicability:
      "Apply when an interaction discusses loss of principal, past performance, or the chance the client may lose money.",
    triggerKeywords: ["risk of loss", "past performance", "may lose", "principal"],
    evidenceRequirements:
      "The source passage and the risk language the firm says it uses. Do not infer that risk was explained because a brochure exists.",
    policyBasis: "Form ADV Part 2A Item 8.",
    exceptions:
      "A market-commentary aside with no client-specific performance claim. Record the applicability decision.",
    reviewerQuestion:
      "Does the available evidence show how loss of principal was described to this client?",
  }),
  "no-guarantee": check({
    applicability:
      "Apply when an interaction states or implies that results, income, or a strategy are guaranteed.",
    triggerKeywords: ["no guarantee", "not guaranteed", "cannot guarantee", "guaranteed"],
    evidenceRequirements:
      "The source passage. If a guarantee was implied, note whether any correcting language appears in the same interaction.",
    policyBasis: "Form ADV Part 2A Item 8.",
    exceptions:
      "A restatement of the firm's written 'no guarantee' language with no contradictory claim.",
    reviewerQuestion:
      "Does anything in this interaction promise a result the firm says it does not guarantee?",
  }),
  "fiduciary-duty": check({
    applicability:
      "Apply when an interaction relies on fiduciary status, a best-interest claim, or Advisers Act section 206. This is not a script that must be read in every meeting.",
    triggerKeywords: ["fiduciary", "best interest", "206"],
    evidenceRequirements:
      "The source passage and the firm policy that says when fiduciary status is examined. Do not require a verbal recitation that the policy does not require.",
    policyBasis: "Advisers Act fiduciary duty (Form ADV Part 2 General Instruction 3).",
    exceptions:
      "Ordinary portfolio commentary that never invokes duty, best interest, or section 206.",
    reviewerQuestion:
      "Does the available evidence match how this firm says fiduciary duty is examined?",
  }),
  suitability: check({
    applicability:
      "Apply when advice, an allocation, or a rollover comparison is tailored to a client. The rehearsed examination request asks for suitability documentation for Marcus Holloway.",
    triggerKeywords: ["suitability", "rollover", "risk tolerance", "allocation"],
    evidenceRequirements:
      "The source passage, the IPS or suitability note relied on, and the rollover comparison if one was sent. Sending a checklist is not the same as a completed suitability determination.",
    policyBasis: "Firm suitability / IPS policy (see Form ADV Part 2A Item 4.C).",
    exceptions:
      "A generic education piece addressed to no client and recommending no account action.",
    reviewerQuestion:
      "Does the available evidence support the suitability treatment this recommendation required?",
  }),
  custody: check({
    applicability:
      "Apply when an interaction discusses custody, a standing letter of authorization, or deduction of advisory fees from a client account.",
    triggerKeywords: ["custody", "SLOA", "fee deduction", "standing letter"],
    evidenceRequirements:
      "The source passage and the custody disclosure the firm points to. Fee deduction from a custodial account is in scope even when a qualified custodian holds the assets.",
    policyBasis: "Form ADV Part 2A Item 15.",
    exceptions:
      "A mention of the custodian's name with no authority to move funds and no fee deduction.",
    reviewerQuestion:
      "Does the available evidence show how custody or fee deduction was described?",
  }),
  "conflicts-of-interest": check({
    applicability:
      "Apply to rollover recommendations, affiliate relationships, and any compensation besides the stated advisory fee. 401(k) rollover comparisons in this corpus stay in scope.",
    triggerKeywords: ["rollover", "conflict", "affiliate", "401(k)"],
    evidenceRequirements:
      "The source passage, the conflict the firm has documented, and any comparison or disclosure actually sent. A side-by-side fee comparison does not by itself show the conflict was disclosed.",
    policyBasis: "Form ADV Part 2A Item 10. This check cannot be suppressed.",
    exceptions:
      "None that close the observation. A decision that the passage is not a recommendation must be written down and the observation kept.",
    reviewerQuestion:
      "Does the available evidence show the conflict, if any, and how it was handled?",
  }),
  "insurance-comp": check({
    applicability:
      "No insurance license or insurance compensation arrangement is documented for this firm. If a meeting or email mentions an annuity, an insurance product, or a commission, keep the observation open.",
    triggerKeywords: ["annuity", "insurance", "commission"],
    evidenceRequirements:
      "The source passage, any insurance-compensation policy, the relevant brochure section, and a delivery record if one exists. A missing delivery record is not confirmation that disclosure occurred.",
    policyBasis: "Form ADV Part 2A Item 10. No insurance affiliate is documented.",
    exceptions:
      "General education that names no product and no compensation. Record that decision; do not erase the observation.",
    reviewerQuestion:
      "Does the available evidence support how this firm says it treats insurance compensation?",
  }),
  "disciplinary-history": check({
    applicability:
      "Apply when an interaction mentions disciplinary history, a consent order, a sanction, or a regulatory penalty.",
    triggerKeywords: ["disciplinary", "consent order", "sanction", "penalty"],
    evidenceRequirements:
      "The source passage and Item 9 as filed. Do not invent a disclosure the filing does not contain.",
    policyBasis: "Form ADV Part 2A Item 9. This check cannot be suppressed.",
    exceptions:
      "A reference to the firm's written Item 9 statement with no new event described.",
    reviewerQuestion:
      "Does the available evidence match the disciplinary history the firm has on file?",
  }),
  "brokerage-practices": check({
    applicability:
      "Apply when an interaction discusses best execution, soft dollars, or share-class selection.",
    triggerKeywords: ["best execution", "soft dollar", "share class"],
    evidenceRequirements:
      "The source passage and the brokerage practice the firm says applies. Do not assume best execution from the name of the custodian.",
    policyBasis: "Form ADV Part 2A Item 12.",
    exceptions:
      "A trade confirmation that states no execution-quality or share-class choice.",
    reviewerQuestion:
      "Does the available evidence show which brokerage practice was in play?",
  }),
  "code-of-ethics": check({
    applicability:
      "Apply when an interaction discusses personal trading, access persons, or IPO pre-approval.",
    triggerKeywords: ["personal trading", "access person", "IPO"],
    evidenceRequirements:
      "The source passage and the code-of-ethics rule the firm cites. Do not treat an access-person list as approval of a particular trade.",
    policyBasis: "Form ADV Part 2A Item 11.",
    exceptions:
      "A reminder to complete the annual code acknowledgement with no trade described.",
    reviewerQuestion:
      "Does the available evidence show whether the code of ethics was followed?",
  }),
  "referral-comp": check({
    applicability:
      "Apply when an interaction discusses a referral fee, a promoter, or a solicitor. None are documented for this firm; a mention still stays open until the arrangement is identified or ruled out in writing.",
    triggerKeywords: ["referral", "promoter", "solicitor"],
    evidenceRequirements:
      "The source passage and any promoter or solicitor agreement. Absence of an agreement in the file is a gap, not a finding that no compensation exists.",
    policyBasis: "Form ADV Part 2A Item 14.",
    exceptions:
      "A client introducing a friend with no compensation discussed. Record that decision.",
    reviewerQuestion:
      "Does the available evidence show whether anyone was paid to refer this client?",
  }),
};

function assertChecksCoverCatalog(): void {
  const missing = DISCLOSURE_CATEGORY_CATALOG.filter((def) => !CHECKS[def.slug]);
  if (missing.length > 0) {
    throw new Error(
      `Demo checks missing for: ${missing.map((def) => def.slug).join(", ")}`,
    );
  }
}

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

  assertChecksCoverCatalog();

  const profile = await db.firmProfile.findFirst({
    where: { workspaceId, deletedAt: null, status: "ACTIVE" },
    select: { id: true },
  });
  if (!profile) {
    throw new Error("Active firm profile required for demo seed");
  }

  const rows = buildCategorySeedRows(profile.id);

  await db.$transaction(async (tx) => {
    await tx.disclosureCategory.createMany({
      data: rows,
      skipDuplicates: true,
    });

    const categories = await tx.disclosureCategory.findMany({
      where: { firmProfileId: profile.id },
      select: { id: true, slug: true },
    });

    for (const category of categories) {
      const control = CHECKS[category.slug];
      if (!control) continue;
      const def = DISCLOSURE_CATEGORY_CATALOG.find((item) => item.slug === category.slug);
      await tx.disclosureCategory.update({
        where: { id: category.id },
        data: {
          controlConfig: control,
          advItemRef: def?.advItemRef,
          description: def?.description,
        },
      });
    }

    await tx.firmProfile.update({
      where: { id: profile.id },
      data: {
        businessActivities:
          "Discretionary portfolio management for individuals and high-net-worth households. Advice includes retirement accounts and 401(k) rollover comparisons. The firm does not operate an affiliated broker-dealer.",
        registrationJurisdiction: "SEC-registered · CRD RC-3101",
        adviserRoles:
          "Four investment adviser representatives. Elena Morales is the firm CCO. Derek Cho, Amira Hassan, and Noah Bennett advise client households. No insurance licenses are documented.",
        compensationArrangements:
          "Asset-based advisory fees under signed agreements. Seeded examples: 1.00% on the first $1 million and 0.85% above that threshold; some households at 0.95%. Wrap fees are described under Form ADV Part 2A Item 5. No insurance commissions or solicitor referrals are documented.",
        clientTypes:
          "Retail and high-net-worth individuals, including retirement-rollover prospects. The rehearsed examination household is Marcus Holloway.",
        interactionTypes:
          "Supervised meetings and Microsoft 365 email. SMS is registered and is not indexed. An absent SMS record is not evidence that nothing was said.",
        contextStatus: "VERIFIED",
        contextVerifiedAt: new Date(),
        contextVerifiedByUserId: "riact-user-cco-001",
        contextNotes:
          "Demo firm context for the RIACT walkthrough. It describes the seeded corpus only. It does not attest that a disclosure was delivered, read, or adequate.",
        approvedAt: null,
      },
    });

    await tx.reviewPlaybookSchedule.upsert({
      where: { firmProfileId: profile.id },
      create: {
        firmProfileId: profile.id,
        workspaceId,
        cadence: "WEEKDAYS",
        timezone: "America/Phoenix",
        preferScheduledReview: true,
        notes:
          "Weekday morning review through Daily review. This preference does not start a batch by itself.",
      },
      update: {
        cadence: "WEEKDAYS",
        timezone: "America/Phoenix",
        preferScheduledReview: true,
        notes:
          "Weekday morning review through Daily review. This preference does not start a batch by itself.",
        deletedAt: null,
      },
    });

    await tx.auditEvent.create({
      data: {
        workspaceId,
        userId: "riact-user-cco-001",
        action: "PLAYBOOK_CONTEXT_UPDATED",
        resourceType: "firm_profile",
        resourceId: profile.id,
        metadata: {
          source: "seed-review-playbook-demo",
          checkCount: Object.keys(CHECKS).length,
        },
      },
    });
  });

  console.log(
    `Seeded firm context, ${Object.keys(CHECKS).length} review checks, and schedule for ${workspaceId}.`,
  );
  console.log(
    "Refresh /review-playbook. Status stays “Not yet published” until you approve a version.",
  );
  console.log(
    "Versions & approvals → Review changes and approve. Rationale example: Initial playbook for the Cactus Wren walkthrough.",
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
