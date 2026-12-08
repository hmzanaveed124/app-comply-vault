/**
 * Single source of truth for disclosure category slugs, display names,
 * sections, never-suppress flags, and regex patterns (UI + flag engine).
 */

export type DisclosureCategorySection = "core" | "regulatory" | "operational";

export type DisclosureBasisKind = "adv_item" | "advisers_act" | "firm_policy";

export type DisclosureCategoryDefinition = {
  slug: string;
  displayName: string;
  section: DisclosureCategorySection;
  neverSuppress: boolean;
  /**
   * Validated brochure / legal basis reference for review guidance.
   * Not every check maps to a Part 2A Item; brochure presence alone does not
   * establish delivery, understanding, or adequate disclosure.
   */
  advItemRef: string;
  basisKind: DisclosureBasisKind;
  description: string;
  patterns: RegExp[];
};

const pattern = (sources: string[]): RegExp[] =>
  sources.map((s) => new RegExp(s, "i"));

export const DISCLOSURE_CATEGORY_CATALOG: readonly DisclosureCategoryDefinition[] =
  [
    {
      slug: "fees-compensation",
      displayName: "Fees & Compensation",
      section: "core",
      neverSuppress: false,
      advItemRef: "Part 2A · Item 5",
      basisKind: "adv_item",
      description:
        "Advisory fees, billing practices, and compensation arrangements.",
      patterns: pattern(["fees?", "compensat", "billing", "advisory fee"]),
    },
    {
      slug: "risk-of-loss",
      displayName: "Risk of Loss",
      section: "core",
      neverSuppress: false,
      advItemRef: "Part 2A · Item 8",
      basisKind: "adv_item",
      description: "Investment risk and potential for loss of principal.",
      patterns: pattern([
        "risk of loss",
        "may lose",
        "past performance",
        "principal",
      ]),
    },
    {
      slug: "no-guarantee",
      displayName: "No Guarantee",
      section: "core",
      neverSuppress: false,
      advItemRef: "Part 2A · Item 8",
      basisKind: "adv_item",
      description: "No guarantee of investment performance or returns.",
      patterns: pattern(["no guarantee", "not guaranteed", "cannot guarantee"]),
    },
    {
      slug: "fiduciary-duty",
      displayName: "Fiduciary Duty",
      section: "core",
      neverSuppress: false,
      // Form ADV Part 2 Gen. Instr. 3 — fiduciary disclosure obligations.
      // Item 13 is Review of Accounts and is not a fiduciary-duty brochure item.
      advItemRef: "Advisers Act fiduciary duty (Part 2 Gen. Instr. 3)",
      basisKind: "advisers_act",
      description:
        "Fiduciary status and obligations. Firm policy defines when and how this is examined — not a universal verbal script for every meeting.",
      patterns: pattern(["fiduciar", "best interest", "206"]),
    },
    {
      slug: "suitability",
      displayName: "Suitability",
      section: "core",
      neverSuppress: false,
      // Item 13 = periodic account review. Tailored advice is Item 4.C.
      advItemRef: "Firm suitability / IPS policy (see Part 2A Item 4.C)",
      basisKind: "firm_policy",
      description:
        "Client suitability and investment policy considerations under the firm's documented approach.",
      patterns: pattern(["suitabilit", "risk tolerance", "investment policy"]),
    },
    {
      slug: "custody",
      displayName: "Custody",
      section: "core",
      neverSuppress: false,
      advItemRef: "Part 2A · Item 15",
      basisKind: "adv_item",
      description: "Custody arrangements, SLOA, and fee deduction practices.",
      patterns: pattern(["custod", "sloa", "fee deduction"]),
    },
    {
      slug: "conflicts-of-interest",
      displayName: "Conflicts of Interest",
      section: "regulatory",
      neverSuppress: true,
      advItemRef: "Part 2A · Item 10",
      basisKind: "adv_item",
      description:
        "Material conflicts assessed in the context of the advisory relationship and relevant recommendations.",
      patterns: pattern(["conflict", "dual.hat", "rollover", "affiliate"]),
    },
    {
      slug: "insurance-comp",
      displayName: "Insurance Comp.",
      section: "regulatory",
      neverSuppress: true,
      advItemRef: "Part 2A · Item 10",
      basisKind: "adv_item",
      description: "Insurance commissions and non-cash compensation.",
      patterns: pattern(["insurance commission", "non.cash", "bonus", "trip"]),
    },
    {
      slug: "disciplinary-history",
      displayName: "Disciplinary History",
      section: "regulatory",
      neverSuppress: true,
      advItemRef: "Part 2A · Item 9",
      basisKind: "adv_item",
      description: "Disciplinary history and regulatory sanctions.",
      patterns: pattern([
        "disciplinar",
        "consent order",
        "sanction",
        "penalty",
      ]),
    },
    {
      slug: "brokerage-practices",
      displayName: "Brokerage Practices",
      section: "operational",
      neverSuppress: false,
      advItemRef: "Part 2A · Item 12",
      basisKind: "adv_item",
      description: "Best execution, soft dollars, and share class selection.",
      patterns: pattern(["best execution", "soft dollar", "share class"]),
    },
    {
      slug: "code-of-ethics",
      displayName: "Code of Ethics",
      section: "operational",
      neverSuppress: false,
      advItemRef: "Part 2A · Item 11",
      basisKind: "adv_item",
      description: "Personal trading, access persons, and IPO pre-approval.",
      patterns: pattern([
        "personal trading",
        "access person",
        "ipo pre.approv",
      ]),
    },
    {
      slug: "referral-comp",
      displayName: "Referral Comp.",
      section: "operational",
      neverSuppress: false,
      advItemRef: "Part 2A · Item 14",
      basisKind: "adv_item",
      description: "Referral arrangements, promoters, and solicitors.",
      patterns: pattern(["referral", "promoter", "solicitor"]),
    },
  ] as const;

export const NEVER_SUPPRESS_SLUGS = DISCLOSURE_CATEGORY_CATALOG.filter(
  (c) => c.neverSuppress,
).map((c) => c.slug);

export function getCategoryBySlug(
  slug: string,
): DisclosureCategoryDefinition | undefined {
  return DISCLOSURE_CATEGORY_CATALOG.find((c) => c.slug === slug);
}

export function getCategoriesBySection(
  section: DisclosureCategorySection,
): DisclosureCategoryDefinition[] {
  return DISCLOSURE_CATEGORY_CATALOG.filter((c) => c.section === section);
}

export function resolveAdvItemRef(
  storedRef: string | null,
  slug: string,
): string | null {
  if (storedRef) {
    return storedRef;
  }
  return getCategoryBySlug(slug)?.advItemRef ?? null;
}

export function iapdFirmSummaryUrl(crdNumber: string): string {
  return `https://adviserinfo.sec.gov/firm/summary/${encodeURIComponent(crdNumber.trim())}`;
}
