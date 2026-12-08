"use client";

import { useMemo, useState } from "react";
import { Input } from "~/components/ui/input";
import type { DisclosureCategoryDto } from "~/lib/firm-profile-types";
import { cn } from "~/lib/utils";

type ReviewChecksTabProps = {
  categories: DisclosureCategoryDto[];
  canWrite: boolean;
  onConfigure: (slug: string) => void;
};

const SECTION_LABELS: Record<string, string> = {
  core: "Core review checks",
  regulatory: "Conflicts & compensation focus",
  operational: "Operational & conduct",
};

type Filter = "all" | "configured" | "setup" | "locked";

export function ReviewChecksTab({
  categories,
  canWrite,
  onConfigure,
}: ReviewChecksTabProps): React.JSX.Element {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return categories.filter((c) => {
      if (filter === "configured" && !c.checkConfigured) return false;
      if (filter === "setup" && c.checkConfigured) return false;
      if (filter === "locked" && !c.neverSuppress) return false;
      if (!q) return true;
      return (
        c.displayName.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        (c.advItemRef?.toLowerCase().includes(q) ?? false) ||
        (c.controlConfig?.policyBasis.toLowerCase().includes(q) ?? false)
      );
    });
  }, [categories, filter, query]);

  const bySection = (["core", "regulatory", "operational"] as const).map(
    (section) => ({
      section,
      rows: filtered.filter((c) => c.section === section),
    }),
  );

  const setupCount = categories.filter((c) => !c.checkConfigured).length;

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-surface-border bg-surface-muted/40 p-3 text-sm text-text-secondary">
        Each check is firm-approved review guidance. An unconfigured check is a
        setup state — not automatically a compliance failure. Do not treat
        uncertain applicability as “not applicable” without a documented
        decision.
      </div>

      {setupCount > 0 ? (
        <p className="text-xs text-text-muted">
          {setupCount} check{setupCount === 1 ? "" : "s"} still need structured
          instructions before they appear as published guidance.
        </p>
      ) : null}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <Input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search checks, policy basis, or source refs…"
          aria-label="Search review checks"
          className="sm:max-w-sm"
        />
        <div className="flex flex-wrap gap-1" role="group" aria-label="Filter checks">
          {(
            [
              ["all", "All"],
              ["configured", "Configured"],
              ["setup", "Needs setup"],
              ["locked", "Always review"],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              className={cn(
                "rounded-md px-2.5 py-1.5 text-xs",
                filter === value
                  ? "bg-brand/10 font-medium text-brand-dark"
                  : "text-text-secondary hover:bg-surface-hover",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-x-auto rounded-lg border border-surface-border">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-surface-muted/60 text-[11px] uppercase tracking-wide text-text-muted">
            <tr>
              <th className="px-3 py-2 font-medium">Check</th>
              <th className="px-3 py-2 font-medium">Applicability</th>
              <th className="px-3 py-2 font-medium">Policy / source basis</th>
              <th className="px-3 py-2 font-medium">Owner</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 font-medium"> </th>
            </tr>
          </thead>
          <tbody>
            {bySection.map(({ section, rows }) =>
              rows.length === 0 ? null : (
                <SectionRows
                  key={section}
                  section={section}
                  rows={rows}
                  canWrite={canWrite}
                  onConfigure={onConfigure}
                />
              ),
            )}
          </tbody>
        </table>
        {filtered.length === 0 ? (
          <p className="p-6 text-center text-sm text-text-muted">
            No checks match this search or filter.
          </p>
        ) : null}
      </div>

      <p className="text-[11px] text-text-muted">
        Firm policy requirements are separate from legal/regulatory references.
        Brochure items do not automatically require the same verbal disclosure
        in every meeting.
      </p>
    </div>
  );
}

function SectionRows({
  section,
  rows,
  canWrite,
  onConfigure,
}: {
  section: string;
  rows: DisclosureCategoryDto[];
  canWrite: boolean;
  onConfigure: (slug: string) => void;
}): React.JSX.Element {
  return (
    <>
      <tr className="border-t border-surface-border bg-surface-page">
        <td
          colSpan={6}
          className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-text-muted"
        >
          {SECTION_LABELS[section] ?? section}
        </td>
      </tr>
      {rows.map((c) => (
        <tr key={c.slug} className="border-t border-surface-border align-top">
          <td className="px-3 py-3">
            <div className="font-medium text-text-primary">{c.displayName}</div>
            <div className="mt-0.5 text-xs text-text-secondary line-clamp-2">
              {c.description}
            </div>
          </td>
          <td className="px-3 py-3 text-xs text-text-secondary">
            {c.controlConfig?.applicability ?? (
              <span className="text-text-muted">Not configured</span>
            )}
          </td>
          <td className="px-3 py-3 text-xs text-text-secondary">
            <div>{c.controlConfig?.policyBasis ?? c.advItemRef ?? "—"}</div>
            {c.advItemRef && c.controlConfig?.policyBasis ? (
              <div className="mt-1 text-[10px] text-text-muted">
                Catalog ref: {c.advItemRef}
              </div>
            ) : null}
          </td>
          <td className="px-3 py-3 text-xs text-text-secondary">
            {c.controlConfig?.reviewOwner ?? "—"}
          </td>
          <td className="px-3 py-3">
            <StatusPill category={c} />
          </td>
          <td className="px-3 py-3 text-right">
            {canWrite ? (
              <button
                type="button"
                className="rounded border border-surface-border px-2 py-1 text-xs text-brand-dark hover:bg-surface-hover"
                onClick={() => onConfigure(c.slug)}
              >
                {c.checkConfigured ? "Edit" : "Set up"}
              </button>
            ) : (
              <button
                type="button"
                className="text-xs text-brand-dark underline"
                onClick={() => onConfigure(c.slug)}
              >
                View
              </button>
            )}
          </td>
        </tr>
      ))}
    </>
  );
}

function StatusPill({
  category,
}: {
  category: DisclosureCategoryDto;
}): React.JSX.Element {
  if (category.neverSuppress) {
    return (
      <span className="rounded bg-surface-muted px-2 py-0.5 text-[10px] font-medium text-text-secondary">
        Always review
      </span>
    );
  }
  if (category.checkConfigured) {
    return (
      <span className="rounded bg-brand/10 px-2 py-0.5 text-[10px] font-medium text-brand-dark">
        Configured
      </span>
    );
  }
  return (
    <span className="rounded bg-surface-muted px-2 py-0.5 text-[10px] font-medium text-text-muted">
      Needs setup
    </span>
  );
}
