import { auth } from "~/server/auth";
import { db } from "~/server/db";
import { redirect } from "next/navigation";
import { buildHomeSummary } from "~/server/dashboard/build-home-summary";
import { HomeView } from "~/components/home/home-view";
import { WelcomeBanner } from "./components/welcome-banner";
import { WorkspaceJourneyPanel } from "~/components/onboarding/workspace-journey";
import { loadWorkspaceJourney } from "~/server/onboarding/load-workspace-journey";
import type { WorkspaceRoleKey } from "~/lib/role-config";
import { redirectPathForMissingWorkspace } from "~/server/workspace/no-workspace-redirect";
import { activeUserWorkspaceWhere } from "~/lib/user-workspace-filters";
import { isDashboardRange, type DashboardRange } from "~/lib/dashboard-types";

export const dynamic = "force-dynamic";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ range?: string | string[]; finding?: string | string[] }>;
}): Promise<React.ReactElement> {
  const session = await auth();

  if (!session?.user?.workspaceId || session.user.workspaceId === "") {
    if (!session?.user) {
      redirect("/auth/signin");
    }
    redirect(
      await redirectPathForMissingWorkspace(session.user.id, session.user.email),
    );
  }

  const workspaceId = session.user.workspaceId;

  const params = await searchParams;
  const range: DashboardRange = isDashboardRange(params.range) ? params.range : "90d";
  const selectedFindingId = typeof params.finding === "string" ? params.finding : undefined;

  const journey = await loadWorkspaceJourney(db, session.user.id, workspaceId);
  if (!journey) {
    redirect(
      await redirectPathForMissingWorkspace(session.user.id, session.user.email),
    );
  }

  // An empty workspace needs a route to value, rather than empty charts.
  if (journey.meetingCount === 0 && !journey.hasCorrespondence) {
    return (
      <div className="min-h-0 bg-surface-page px-4 py-6 sm:px-6">
        <WorkspaceJourneyPanel journey={journey} />
      </div>
    );
  }

  const [summary, membership, workspace, inviteAccepted] = await Promise.all([
    buildHomeSummary(db, { workspaceId, userId: session.user.id, range }),
    db.userWorkspace.findFirst({
      where: {
        userId: session.user.id,
        workspaceId,
        ...activeUserWorkspaceWhere,
      },
      select: { onboardingDismissedAt: true, role: true },
    }),
    db.workspace.findUnique({
      where: { id: workspaceId },
      select: { name: true },
    }),
    db.auditEvent.findFirst({
      where: {
        workspaceId,
        userId: session.user.id,
        action: "INVITE_ACCEPTED",
      },
      select: { id: true },
    }),
  ]);

  const showWelcomeBanner =
    membership != null &&
    membership.onboardingDismissedAt == null &&
    inviteAccepted != null;

  return (
    <div className="min-h-0 bg-surface-page px-4 py-6 sm:px-6 lg:py-8">
      <WorkspaceJourneyPanel journey={journey} />
      {showWelcomeBanner && workspace && membership ? (
        <WelcomeBanner
          workspaceId={workspaceId}
          workspaceName={workspace.name}
          role={membership.role as WorkspaceRoleKey}
        />
      ) : null}
      <HomeView
        summary={summary}
        workspaceName={workspace?.name ?? journey.workspaceName}
        selectedFindingId={selectedFindingId}
      />
    </div>
  );
}
