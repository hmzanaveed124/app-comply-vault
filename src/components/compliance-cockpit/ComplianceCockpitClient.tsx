"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "~/lib/toast";
import type { CockpitBundleDto } from "~/lib/firm-profile-types";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { PlaybookHeader } from "./PlaybookHeader";
import { FirmContextTab } from "./FirmContextTab";
import { ReviewChecksTab } from "./ReviewChecksTab";
import { ReviewScheduleTab } from "./ReviewScheduleTab";
import { VersionsApprovalsTab } from "./VersionsApprovalsTab";
import { ContextualControlEditor } from "./ContextualControlEditor";
import { SuppressionEvidenceModal } from "./SuppressionEvidenceModal";
import { ApproveProfileModal } from "./ApproveProfileModal";
import { FirstRunWizard } from "./FirstRunWizard";
import type { DisclosureCategoryDto } from "~/lib/firm-profile-types";

type ComplianceCockpitClientProps = CockpitBundleDto & {
  workspaceId: string;
  canWrite: boolean;
};

export function ComplianceCockpitClient(
  props: ComplianceCockpitClientProps,
): React.JSX.Element {
  const router = useRouter();
  const [categories, setCategories] = useState(props.categories);
  const [profile, setProfile] = useState(props.profile);
  const [suppressionLog, setSuppressionLog] = useState(props.suppressionLog);
  const [versions, setVersions] = useState(props.versions);
  const [schedule, setSchedule] = useState(props.schedule);
  const [metrics, setMetrics] = useState(props.metrics);
  const [recordHandling, setRecordHandling] = useState(props.recordHandling);
  const [invalidatedApprovalAt, setInvalidatedApprovalAt] = useState(
    props.invalidatedApprovalAt,
  );
  const [workspaceName, setWorkspaceName] = useState(props.workspaceName);
  const [evidenceSlug, setEvidenceSlug] = useState<string | null>(null);
  const [approveOpen, setApproveOpen] = useState(false);
  const [controlCategory, setControlCategory] =
    useState<DisclosureCategoryDto | null>(null);
  const [tab, setTab] = useState("checks");

  const refresh = useCallback(async (): Promise<void> => {
    const res = await fetch(
      `/api/workspaces/${props.workspaceId}/firm-profile`,
    );
    if (!res.ok) return;
    const json = (await res.json()) as {
      data: CockpitBundleDto & { canWrite: boolean };
    };
    setCategories(json.data.categories);
    setProfile(json.data.profile);
    setSuppressionLog(json.data.suppressionLog);
    setVersions(json.data.versions);
    setSchedule(json.data.schedule);
    setMetrics(json.data.metrics);
    setRecordHandling(json.data.recordHandling);
    setInvalidatedApprovalAt(json.data.invalidatedApprovalAt);
    setWorkspaceName(json.data.workspaceName);
    router.refresh();
  }, [props.workspaceId, router]);

  if (!profile || profile.status === "DRAFT") {
    return (
      <FirstRunWizard
        workspaceId={props.workspaceId}
        initialDraft={
          profile
            ? {
                crdNumber: profile.crdNumber,
                ccoName: profile.ccoName,
                advFilingDate: profile.advFilingDate,
                aumUsd: profile.aumUsd,
                advDocumentUrl: profile.advDocumentUrl,
                riskFlags: profile.riskFlags,
              }
            : undefined
        }
        onComplete={() => void refresh()}
      />
    );
  }

  const handleConfigure = (slug: string): void => {
    const cat = categories.find((c) => c.slug === slug);
    if (!cat) return;
    setControlCategory(cat);
  };

  const patchCategory = async (
    slug: string,
    status: "ACTIVE" | "SUPPRESSING",
    suppressionEvidence?: string,
  ): Promise<void> => {
    const res = await fetch(
      `/api/workspaces/${props.workspaceId}/firm-profile/categories/${slug}`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, suppressionEvidence }),
      },
    );
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      if (res.status === 422) {
        setEvidenceSlug(slug);
        throw new Error(data.error ?? "Evidence required");
      }
      toast.error("Could not save — try again.");
      throw new Error(data.error ?? "Save failed");
    }
    await refresh();
    toast.success(
      status === "SUPPRESSING"
        ? "Legacy suppression activated (historical record)"
        : "Legacy suppression deactivated",
    );
  };

  const handleApprove = async (changeRationale: string): Promise<void> => {
    const res = await fetch(
      `/api/workspaces/${props.workspaceId}/firm-profile/approve`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ changeRationale }),
      },
    );
    if (!res.ok) {
      const data = (await res.json()) as { error?: string };
      throw new Error(data.error ?? "Approval failed");
    }
    await refresh();
    toast.success("Playbook version published");
  };

  const needsReapproval =
    profile.needsReapproval ||
    (invalidatedApprovalAt != null && !profile.approvedAt);

  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] flex-col bg-surface-page">
      <PlaybookHeader
        workspaceName={workspaceName}
        profile={profile}
        canWrite={props.canWrite}
        needsReapproval={needsReapproval}
        invalidatedApprovalAt={invalidatedApprovalAt}
        configuredCheckCount={metrics.configuredCheckCount}
        publishedCheckCount={metrics.publishedCheckCount}
        onReviewChanges={() => {
          setTab("versions");
          setApproveOpen(true);
        }}
      />

      <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-4 sm:px-6">
        <Tabs value={tab} onValueChange={setTab} className="w-full">
          <TabsList className="mb-4">
            <TabsTrigger value="context">Firm context</TabsTrigger>
            <TabsTrigger value="checks">Review checks</TabsTrigger>
            <TabsTrigger value="schedule">Review schedule</TabsTrigger>
            <TabsTrigger value="versions">Versions & approvals</TabsTrigger>
          </TabsList>

          <TabsContent value="context" className="pt-2">
            <FirmContextTab
              workspaceId={props.workspaceId}
              profile={profile}
              canWrite={props.canWrite}
              recordHandling={recordHandling}
              onSaved={refresh}
            />
          </TabsContent>

          <TabsContent value="checks" className="pt-2">
            <ReviewChecksTab
              categories={categories}
              canWrite={props.canWrite}
              onConfigure={handleConfigure}
            />
          </TabsContent>

          <TabsContent value="schedule" className="pt-2">
            <ReviewScheduleTab
              workspaceId={props.workspaceId}
              schedule={schedule}
              canWrite={props.canWrite}
              onSaved={refresh}
            />
          </TabsContent>

          <TabsContent value="versions" className="pt-2">
            <VersionsApprovalsTab
              versions={versions}
              publishedVersionNumber={profile.publishedVersionNumber}
              needsReapproval={needsReapproval}
              suppressionLog={suppressionLog}
              canWrite={props.canWrite}
              onApprove={() => setApproveOpen(true)}
            />
          </TabsContent>
        </Tabs>
      </div>

      <ContextualControlEditor
        category={controlCategory}
        workspaceId={props.workspaceId}
        canWrite={props.canWrite}
        onClose={() => setControlCategory(null)}
        onSaved={refresh}
      />
      <SuppressionEvidenceModal
        open={evidenceSlug != null}
        slug={evidenceSlug}
        onClose={() => setEvidenceSlug(null)}
        onConfirm={async (evidence) => {
          if (!evidenceSlug) return;
          await patchCategory(evidenceSlug, "SUPPRESSING", evidence);
          setEvidenceSlug(null);
        }}
      />

      <ApproveProfileModal
        open={approveOpen}
        categories={categories}
        nextVersionNumber={profile.publishedVersionNumber + 1}
        onClose={() => setApproveOpen(false)}
        onConfirm={handleApprove}
      />
    </div>
  );
}
