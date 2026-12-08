import { redirect } from "next/navigation";
import { auth } from "~/server/auth";
import { db } from "~/server/db";
import { buildDashboardSummary } from "~/server/dashboard/build-dashboard-summary";
import { redirectPathForMissingWorkspace } from "~/server/workspace/no-workspace-redirect";
import { ClientsTable } from "~/components/clients/clients-table";

export const dynamic = "force-dynamic";

export default async function ClientsPage(): Promise<React.JSX.Element> {
  const session = await auth();
  if (!session?.user?.workspaceId) {
    if (!session?.user) redirect("/auth/signin");
    redirect(await redirectPathForMissingWorkspace(session.user.id, session.user.email));
  }

  const summary = await buildDashboardSummary(db, session.user.workspaceId, "90d");

  return (
    <div className="min-h-0 bg-surface-page px-4 py-6 sm:px-6 lg:py-8">
      <div className="mx-auto w-full max-w-[1240px] space-y-6">
        <header>
          <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.015em] text-text-primary sm:text-[30px]">
            Clients
          </h1>
          <p className="mt-1 text-[14px] text-text-secondary">
            Every client with a meeting in this workspace, all time. Open findings count
            findings that are open, in remediation or pending verification.
          </p>
        </header>
        <ClientsTable clients={summary.clients} />
      </div>
    </div>
  );
}
