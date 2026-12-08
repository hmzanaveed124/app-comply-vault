"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "~/components/ui/button";
import { Label } from "~/components/ui/label";
import { Textarea } from "~/components/ui/textarea";
import { Input } from "~/components/ui/input";
import type {
  FirmProfileDto,
  RecordHandlingLinkDto,
} from "~/lib/firm-profile-types";
import { toast } from "~/lib/toast";

type FirmContextTabProps = {
  workspaceId: string;
  profile: FirmProfileDto;
  canWrite: boolean;
  recordHandling: RecordHandlingLinkDto;
  onSaved: () => Promise<void>;
};

const STATUS_HELP: Record<string, string> = {
  UNKNOWN: "Not yet assessed",
  DRAFT: "Draft — not verified",
  VERIFIED: "Verified by a permitted user",
  STALE: "May be outdated — re-verify",
  UNAVAILABLE: "Source unavailable",
};

export function FirmContextTab({
  workspaceId,
  profile,
  canWrite,
  recordHandling,
  onSaved,
}: FirmContextTabProps): React.JSX.Element {
  const ctx = profile.context;
  const [form, setForm] = useState({
    businessActivities: ctx.businessActivities ?? "",
    registrationJurisdiction: ctx.registrationJurisdiction ?? "",
    adviserRoles: ctx.adviserRoles ?? "",
    compensationArrangements: ctx.compensationArrangements ?? "",
    clientTypes: ctx.clientTypes ?? "",
    interactionTypes: ctx.interactionTypes ?? "",
    contextNotes: ctx.contextNotes ?? "",
    contextStatus: ctx.contextStatus,
  });
  const [saving, setSaving] = useState(false);

  const setField = (key: keyof typeof form, value: string): void => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const save = async (markVerified: boolean): Promise<void> => {
    setSaving(true);
    try {
      const res = await fetch(
        `/api/workspaces/${workspaceId}/firm-profile/context`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            businessActivities: form.businessActivities || null,
            registrationJurisdiction: form.registrationJurisdiction || null,
            adviserRoles: form.adviserRoles || null,
            compensationArrangements: form.compensationArrangements || null,
            clientTypes: form.clientTypes || null,
            interactionTypes: form.interactionTypes || null,
            contextNotes: form.contextNotes || null,
            contextStatus: markVerified ? "VERIFIED" : form.contextStatus,
            markVerified,
          }),
        },
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Could not save context");
      await onSaved();
      toast.success(
        markVerified ? "Context marked verified" : "Firm context saved",
      );
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save context");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-surface-border bg-surface-muted/40 p-4 text-sm text-text-secondary">
        Firm context helps reviewers interpret interactions. Document presence
        alone does not establish delivery, understanding, applicability, or
        adequate disclosure. AI-extracted suggestions remain suggestions until
        accepted.
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className="rounded bg-surface-muted px-2 py-1 font-medium text-text-primary">
          {STATUS_HELP[ctx.contextStatus] ?? ctx.contextStatus}
        </span>
        {ctx.contextVerifiedAt ? (
          <span className="text-text-muted">
            Last verified{" "}
            {new Date(ctx.contextVerifiedAt).toLocaleString()}
          </span>
        ) : null}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {(
          [
            [
              "businessActivities",
              "Business activities",
              "Describe advisory services and material business lines.",
            ],
            [
              "registrationJurisdiction",
              "Registration / jurisdiction",
              "e.g. SEC-registered, state-registered (CA), dual.",
            ],
            [
              "adviserRoles",
              "Adviser roles",
              "Documented roles (IARs, insurance-licensed, etc.).",
            ],
            [
              "compensationArrangements",
              "Compensation arrangements",
              "Fee-only, commissions, insurance, referral — as documented.",
            ],
            [
              "clientTypes",
              "Client types",
              "Retail, high-net-worth, retirement plan, etc.",
            ],
            [
              "interactionTypes",
              "Interaction types reviewed",
              "Meetings, email, messaging — what this playbook covers.",
            ],
          ] as const
        ).map(([key, label, help]) => (
          <div key={key} className="space-y-1">
            <Label htmlFor={`ctx-${key}`}>{label}</Label>
            <p className="text-[11px] text-text-muted">{help}</p>
            {key === "registrationJurisdiction" ? (
              <Input
                id={`ctx-${key}`}
                value={form[key]}
                disabled={!canWrite || saving}
                onChange={(e) => setField(key, e.target.value)}
              />
            ) : (
              <Textarea
                id={`ctx-${key}`}
                value={form[key]}
                disabled={!canWrite || saving}
                rows={3}
                onChange={(e) => setField(key, e.target.value)}
              />
            )}
          </div>
        ))}
      </div>

      <div className="space-y-1">
        <Label htmlFor="ctx-notes">Context notes</Label>
        <Textarea
          id="ctx-notes"
          value={form.contextNotes}
          disabled={!canWrite || saving}
          rows={3}
          onChange={(e) => setField("contextNotes", e.target.value)}
        />
      </div>

      <div className="rounded-lg border border-surface-border bg-surface-card p-4">
        <h3 className="text-sm font-medium text-text-primary">
          Source documents
        </h3>
        <p className="mt-1 text-xs text-text-secondary">
          Uploaded brochures and agreements inform checks; they do not
          automatically close concerns.
        </p>
        <ul className="mt-3 space-y-2 text-sm">
          <li>
            ADV Part 2A:{" "}
            {profile.advDocumentUrl ? (
              <a
                href={profile.advDocumentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-brand-dark underline"
              >
                Open linked brochure
              </a>
            ) : (
              <span className="text-text-muted">Not linked</span>
            )}
            {profile.advFilingDate
              ? ` · filed ${new Date(profile.advFilingDate).toLocaleDateString()}`
              : ""}
          </li>
          <li className="text-xs text-text-muted">
            Indexing / live brochure parse is not enabled in this workspace —
            category basis refs use the validated catalog until parse is
            available.
          </li>
        </ul>
      </div>

      <div className="rounded-lg border border-surface-border bg-surface-card p-4">
        <h3 className="text-sm font-medium text-text-primary">
          Record handling
        </h3>
        <p className="mt-1 text-xs text-text-secondary">
          Retention, access, and media posture are configured in administration
          — not on this playbook.
        </p>
        <ul className="mt-2 space-y-1 text-sm text-text-secondary">
          <li>Retention floor: {recordHandling.retentionYears} years</li>
          <li>Fiscal timezone: {recordHandling.fiscalTimezone}</li>
          <li>
            Legal hold:{" "}
            {recordHandling.legalHold
              ? "Enforced (server flag)"
              : "Not active"}
          </li>
          <li>
            Media posture:{" "}
            {recordHandling.mediaPosture ?? "Not decided"}
          </li>
        </ul>
        <div className="mt-3 flex flex-wrap gap-3 text-sm">
          <Link href={recordHandling.settingsHref} className="text-brand underline">
            Workspace settings
          </Link>
          <Link
            href={recordHandling.mediaPostureHref}
            className="text-brand underline"
          >
            Media posture
          </Link>
        </div>
      </div>

      {canWrite ? (
        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={() => void save(false)}
          >
            {saving ? "Saving…" : "Save draft context"}
          </Button>
          <Button
            type="button"
            className="bg-brand text-white"
            disabled={saving}
            onClick={() => void save(true)}
          >
            Save and mark verified
          </Button>
        </div>
      ) : null}
    </div>
  );
}
