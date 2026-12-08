"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Textarea } from "~/components/ui/textarea";
import type { ReviewPlaybookScheduleDto } from "~/lib/firm-profile-types";
import { toast } from "~/lib/toast";

type ReviewScheduleTabProps = {
  workspaceId: string;
  schedule: ReviewPlaybookScheduleDto;
  canWrite: boolean;
  onSaved: () => Promise<void>;
};

export function ReviewScheduleTab({
  workspaceId,
  schedule,
  canWrite,
  onSaved,
}: ReviewScheduleTabProps): React.JSX.Element {
  const [cadence, setCadence] = useState(schedule.cadence);
  const [timezone, setTimezone] = useState(schedule.timezone);
  const [notes, setNotes] = useState(schedule.notes ?? "");
  const [preferScheduledReview, setPreferScheduledReview] = useState(
    schedule.preferScheduledReview,
  );
  const [randomPercentage, setRandomPercentage] = useState(
    schedule.sampling?.randomPercentage ?? 3,
  );
  const [saving, setSaving] = useState(false);

  const save = async (): Promise<void> => {
    setSaving(true);
    try {
      const res = await fetch(
        `/api/workspaces/${workspaceId}/firm-profile/schedule`,
        {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            cadence,
            timezone,
            notes: notes || null,
            preferScheduledReview,
            sampling: { randomPercentage },
          }),
        },
      );
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? "Could not save schedule");
      await onSaved();
      toast.success("Schedule preferences saved");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save schedule");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="rounded-lg border border-surface-border bg-surface-muted/40 p-4 text-sm text-text-secondary">
        Prefer scheduled / batch review for ordinary work. Preferences are
        stored on the server. A dedicated playbook batch cron is{" "}
        <strong className="font-medium text-text-primary">not wired yet</strong>
        — ordinary review continues through{" "}
        <Link href="/review-session" className="text-brand underline">
          Daily review
        </Link>{" "}
        and existing meeting processing jobs. This page will not show a working
        “nightly review enabled” state until that backend exists.
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="space-y-1">
          <Label htmlFor="cadence">Preferred cadence</Label>
          <select
            id="cadence"
            className="flex h-9 w-full rounded-md border border-surface-border bg-surface-card px-3 text-sm"
            value={cadence}
            disabled={!canWrite || saving}
            onChange={(e) =>
              setCadence(e.target.value as ReviewPlaybookScheduleDto["cadence"])
            }
          >
            <option value="DAILY">Daily</option>
            <option value="WEEKDAYS">Weekdays</option>
            <option value="WEEKLY">Weekly</option>
          </select>
        </div>
        <div className="space-y-1">
          <Label htmlFor="timezone">Timezone (IANA)</Label>
          <Input
            id="timezone"
            value={timezone}
            disabled={!canWrite || saving}
            onChange={(e) => setTimezone(e.target.value)}
            placeholder="America/New_York"
          />
          <p className="text-[11px] text-text-muted">
            Used for preference display and future scheduler DST handling.
          </p>
        </div>
      </div>

      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          className="mt-1"
          checked={preferScheduledReview}
          disabled={!canWrite || saving}
          onChange={(e) => setPreferScheduledReview(e.target.checked)}
        />
        <span>
          Prefer scheduled batch review over ad-hoc after every interaction.
          Urgent escalation pathways remain separately authorised where they
          already exist.
        </span>
      </label>

      <div className="space-y-1">
        <Label htmlFor="sched-notes">Schedule notes</Label>
        <Textarea
          id="sched-notes"
          rows={3}
          value={notes}
          disabled={!canWrite || saving}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="Assigned reviewers, escalation contacts, sampling intent…"
        />
      </div>

      <div className="rounded-lg border border-surface-border bg-surface-card p-4">
        <h3 className="text-sm font-medium">Routine sampling</h3>
        <p className="mt-1 text-xs text-text-secondary">
          Sampling records its selection basis on the interaction. “No
          observations detected” is distinct from “human-reviewed.”
        </p>
        {schedule.sampling ? (
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="random-pct">Random sample %</Label>
              <Input
                id="random-pct"
                type="number"
                min={0}
                max={100}
                value={randomPercentage}
                disabled={!canWrite || saving}
                onChange={(e) => setRandomPercentage(Number(e.target.value))}
              />
            </div>
            <ul className="space-y-1 text-xs text-text-secondary">
              <li>
                Adviser-risk sampling:{" "}
                {schedule.sampling.adviserRiskEnabled ? "On" : "Off"}
              </li>
              <li>
                New-adviser sampling:{" "}
                {schedule.sampling.newAdviserEnabled ? "On" : "Off"}
              </li>
              <li>
                Staleness sampling:{" "}
                {schedule.sampling.timeSinceLastReviewEnabled ? "On" : "Off"}
              </li>
              <li>
                Manual selection:{" "}
                {schedule.sampling.manualSelectionEnabled ? "On" : "Off"}
              </li>
            </ul>
          </div>
        ) : (
          <p className="mt-2 text-xs text-text-muted">
            Sampling configuration is not available for this workspace yet.
          </p>
        )}
      </div>

      <div className="rounded-lg border border-dashed border-surface-border p-4 text-sm text-text-secondary">
        <p className="font-medium text-text-primary">Run status</p>
        <p className="mt-1">
          Last dedicated playbook run: not available (no playbook scheduler).
        </p>
        <p className="mt-1">
          Operational batches: use Daily review for the current firm window,
          including processing gaps and follow-up.
        </p>
        {schedule.updatedAt ? (
          <p className="mt-2 text-xs text-text-muted">
            Preferences last saved {new Date(schedule.updatedAt).toLocaleString()}
          </p>
        ) : null}
      </div>

      {canWrite ? (
        <Button
          type="button"
          className="bg-brand text-white"
          disabled={saving}
          onClick={() => void save()}
        >
          {saving ? "Saving…" : "Save schedule preferences"}
        </Button>
      ) : null}
    </div>
  );
}
