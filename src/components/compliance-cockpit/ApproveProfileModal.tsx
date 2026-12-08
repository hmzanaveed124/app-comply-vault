"use client";

import { useState } from "react";
import { Button } from "~/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Label } from "~/components/ui/label";
import { Textarea } from "~/components/ui/textarea";
import type { DisclosureCategoryDto } from "~/lib/firm-profile-types";

type ApproveProfileModalProps = {
  open: boolean;
  categories: DisclosureCategoryDto[];
  nextVersionNumber: number;
  onClose: () => void;
  onConfirm: (changeRationale: string) => Promise<void>;
};

export function ApproveProfileModal({
  open,
  categories,
  nextVersionNumber,
  onClose,
  onConfirm,
}: ApproveProfileModalProps): React.JSX.Element {
  const [confirmed, setConfirmed] = useState(false);
  const [rationale, setRationale] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const configured = categories.filter((c) => c.checkConfigured);

  const handleConfirm = async (): Promise<void> => {
    if (!confirmed || rationale.trim().length < 10) return;
    setSaving(true);
    setError(null);
    try {
      await onConfirm(rationale.trim());
      setConfirmed(false);
      setRationale("");
      onClose();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Approval failed. Changes not committed.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Approve playbook version v{nextVersionNumber}
          </DialogTitle>
          <DialogDescription>
            Review the change scope, then publish approved review instructions.
            This does not establish that any client disclosure is adequate.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3 text-sm">
          <p className="text-text-secondary">
            {configured.length} structured check
            {configured.length === 1 ? "" : "s"} · {categories.length} total
            categories in scope
          </p>
          {configured.length > 0 ? (
            <ul className="max-h-48 space-y-2 overflow-y-auto">
              {configured.map((c) => (
                <li
                  key={c.slug}
                  className="rounded border border-surface-border p-2"
                >
                  <div className="font-medium">{c.displayName}</div>
                  <div className="text-xs text-text-muted">
                    {c.controlConfig?.applicability}
                    {c.controlConfig?.effectiveDate
                      ? ` · Effective ${c.controlConfig.effectiveDate}`
                      : ""}
                  </div>
                  {c.controlConfig?.reviewerQuestion ? (
                    <div className="mt-1 text-xs text-text-secondary">
                      Reviewer question: {c.controlConfig.reviewerQuestion}
                    </div>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-text-muted">
              No structured checks configured yet. You can still publish firm
              context and schedule preferences; baseline observations remain
              available for human review.
            </p>
          )}
        </div>

        <div className="space-y-1">
          <Label htmlFor="change-rationale">Change rationale</Label>
          <Textarea
            id="change-rationale"
            value={rationale}
            onChange={(e) => setRationale(e.target.value)}
            rows={3}
            placeholder="What changed in instructions, applicability, sources, schedule, or routing?"
          />
          <p className="text-[11px] text-text-muted">
            Required. Recorded with approver identity and timestamp.
          </p>
        </div>

        <label className="flex items-start gap-2 text-sm">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
            className="mt-1"
          />
          <span>
            I approve these review instructions for version v{nextVersionNumber}
            . Stale edits will not silently overwrite newer changes. Prior
            versions remain accessible for historical runs.
          </span>
        </label>
        {error ? <p className="text-sm text-semantic-danger">{error}</p> : null}
        <DialogFooter>
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="button"
            disabled={!confirmed || rationale.trim().length < 10 || saving}
            className="bg-brand text-white"
            onClick={() => void handleConfirm()}
          >
            {saving ? "Approving…" : `Publish v${nextVersionNumber}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
