"use client";
import { useEffect, useState } from "react";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "~/components/ui/dialog";
import { Textarea } from "~/components/ui/textarea";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  contextualControlSchema,
  type ContextualControl,
} from "~/lib/contextual-control";
import type { DisclosureCategoryDto } from "~/lib/firm-profile-types";

export function ContextualControlEditor({
  category,
  workspaceId,
  onClose,
  onSaved,
  canWrite,
}: {
  category: DisclosureCategoryDto | null;
  workspaceId: string;
  onClose: () => void;
  onSaved: () => Promise<void>;
  canWrite: boolean;
}): React.JSX.Element {
  const [value, setValue] = useState<ContextualControl>({
    applicability: "",
    triggerKeywords: [],
    evidenceRequirements: "",
    policyBasis: "",
    exceptions: "",
    effectiveDate: new Date().toISOString().slice(0, 10),
    reviewerQuestion: "",
    missingEvidenceHandling: "",
    reviewOwner: "",
  });
  const [keywords, setKeywords] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const config = category?.controlConfig;
    setValue(
      config ?? {
        applicability: "",
        triggerKeywords: [],
        evidenceRequirements: "",
        policyBasis: "",
        exceptions: "",
        effectiveDate: new Date().toISOString().slice(0, 10),
        reviewerQuestion: "",
        missingEvidenceHandling: "",
        reviewOwner: "",
      },
    );
    setKeywords(config?.triggerKeywords.join(", ") ?? "");
    setError(null);
  }, [category]);
  async function save() {
    if (!canWrite) return;
    const parsed = contextualControlSchema.safeParse({
      ...value,
      triggerKeywords: keywords
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean),
      reviewerQuestion: value.reviewerQuestion || undefined,
      missingEvidenceHandling: value.missingEvidenceHandling || undefined,
      reviewOwner: value.reviewOwner || undefined,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Complete all fields");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const res = await fetch(
        `/api/workspaces/${workspaceId}/firm-profile/categories/${category!.slug}/control`,
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(parsed.data),
        },
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Could not save control");
      await onSaved();
      onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save control");
    } finally {
      setSaving(false);
    }
  }
  return (
    <Dialog
      open={!!category}
      onOpenChange={(open) => !open && !saving && onClose()}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{category?.displayName}: review check</DialogTitle>
          <DialogDescription>
            Firm-approved instructions for preparing supervisory review. Save
            the check, then approve a playbook version to publish. Catalog
            basis: {category?.advItemRef ?? "—"}. Brochure presence alone does
            not close a concern.
          </DialogDescription>
        </DialogHeader>
        {(
          [
            [
              "applicability",
              "When relevant — activities, adviser/client context, triggers",
            ],
            ["evidenceRequirements", "Evidence to examine and supported source types"],
            [
              "reviewerQuestion",
              "Reviewer question (what should the reviewer assess?)",
            ],
            [
              "missingEvidenceHandling",
              "When information is missing or applicability is uncertain",
            ],
            ["policyBasis", "Firm policy reference (separate from legal citations)"],
            ["exceptions", "Documented applicability decisions / exceptions"],
          ] as const
        ).map(([key, label]) => (
          <div key={key} className="space-y-1">
            <Label htmlFor={`control-${key}`}>{label}</Label>
            <Textarea
              id={`control-${key}`}
              value={value[key] ?? ""}
              disabled={!canWrite || saving}
              onChange={(e) =>
                setValue((v) => ({ ...v, [key]: e.target.value }))
              }
            />
          </div>
        ))}
        <div className="space-y-1">
          <Label htmlFor="control-owner">Review owner / routing</Label>
          <Input
            id="control-owner"
            value={value.reviewOwner ?? ""}
            disabled={!canWrite || saving}
            onChange={(e) =>
              setValue((v) => ({ ...v, reviewOwner: e.target.value }))
            }
            placeholder="e.g. Outsourced CCO desk"
          />
        </div>
        <Label htmlFor="control-keywords">
          Recommendation trigger keywords (comma separated)
        </Label>
        <Input
          id="control-keywords"
          value={keywords}
          disabled={!canWrite || saving}
          onChange={(e) => setKeywords(e.target.value)}
          placeholder="annuity, rollover, commission"
        />
        <Label htmlFor="control-date">Effective date</Label>
        <Input
          id="control-date"
          type="date"
          value={value.effectiveDate}
          disabled={!canWrite || saving}
          onChange={(e) =>
            setValue((v) => ({ ...v, effectiveDate: e.target.value }))
          }
        />
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        {canWrite ? (
          <Button disabled={saving} onClick={() => void save()}>
            {saving ? "Saving…" : "Save for version approval"}
          </Button>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}
