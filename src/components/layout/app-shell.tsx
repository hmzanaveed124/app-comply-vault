"use client";

import { cn } from "~/lib/utils";
import { SidebarProvider, useSidebar } from "~/components/layout/sidebar-context";
import { AssistantProvider } from "~/components/assistant/assistant-context";
import { AssistantPanel } from "~/components/assistant/assistant-panel";

type AppShellProps = {
  sidebar: React.ReactNode;
  topBar: React.ReactNode;
  children: React.ReactNode;
  /** User + firm boundary for assistant conversation state. */
  assistantScope: string;
};

function AppShellInner({
  sidebar,
  topBar,
  children,
}: Omit<AppShellProps, "assistantScope">): React.JSX.Element {
  const { collapsed } = useSidebar();
  // Both literal classes are present so Tailwind can statically detect them.
  const pad = collapsed ? "lg:pl-[var(--cv-sidebar-collapsed-width)]" : "lg:pl-[var(--cv-sidebar-width)]";

  return (
    <>
      {sidebar}
      <div
        className={cn(
          "fixed inset-x-0 top-0 z-40 transition-[padding] duration-200 ease-out motion-reduce:transition-none",
          pad,
        )}
      >
        {topBar}
      </div>
      <main
        className={cn(
          "min-h-screen pt-[var(--cv-header-height)] transition-[padding] duration-200 ease-out motion-reduce:transition-none",
          pad,
        )}
      >
        {children}
      </main>
      <AssistantPanel />
    </>
  );
}

export function AppShell({ assistantScope, ...props }: AppShellProps): React.JSX.Element {
  return (
    <SidebarProvider>
      <AssistantProvider scopeKey={assistantScope}>
        <AppShellInner {...props} />
      </AssistantProvider>
    </SidebarProvider>
  );
}
