"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { signOut } from "next-auth/react";
import { MotionConfig, motion } from "motion/react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "~/lib/toast";
import { Button } from "~/components/ui/button";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "~/components/ui/sheet";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "~/components/ui/tooltip";
import { LogOut, Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { ROLE_CONFIG, type WorkspaceRoleKey } from "~/lib/role-config";
import { isRelease1DemoEnabled } from "~/lib/feature-flags";
import { cn } from "~/lib/utils";
import { WorkspaceDropdown } from "~/components/layout/workspace-dropdown";
import { useSidebar } from "~/components/layout/sidebar-context";
import {
  activeChildHref,
  buildNav,
  isSectionActive,
  type NavSection,
} from "~/components/layout/nav-config";
import { fetchTeamMembers, workspaceDtoToWorkspace } from "~/lib/workspace-api";
import type { TeamMember, Workspace } from "~/lib/types";
import type { WorkspaceListItemDto } from "~/lib/workspace-types";

const NAV_MOTION = {
  type: "spring" as const,
  stiffness: 420,
  damping: 34,
  mass: 0.7,
};

export type AppSidebarProps = {
  userEmail?: string | null;
  userName?: string | null;
  userRole?: string | null;
  activeWorkspaceId: string;
  workspaces: WorkspaceListItemDto[];
  reviewQueueCount?: number;
};

function initials(
  name: string | null | undefined,
  email: string | null | undefined,
): string {
  const n = (name ?? "").trim();
  if (n.length > 0) {
    const parts = n.split(/\s+/).filter(Boolean);
    if (parts.length >= 2) {
      return (parts[0]![0]! + parts[1]![0]!).toUpperCase();
    }
    return n.slice(0, 2).toUpperCase();
  }
  const e = (email ?? "").trim();
  if (e.length > 0) return e.slice(0, 2).toUpperCase();
  return "CV";
}

function badgeText(count: number): string {
  return count > 99 ? "99+" : String(count);
}

type AppSidebarPanelProps = {
  userEmail?: string | null;
  userName?: string | null;
  userRole?: string | null;
  activeWorkspaceId: string;
  activeWorkspace: Workspace | null;
  workspaceList: Workspace[];
  workspaces: WorkspaceListItemDto[];
  teamMembers: TeamMember[];
  teamLoading: boolean;
  reviewQueueCount: number;
  pathname: string | null;
  collapsed: boolean;
  /** Unique layoutId scope so desktop/mobile panels don't share one active pill. */
  navLayoutId: string;
  onToggleCollapse?: () => void;
  onSelectWorkspace: (ws: Workspace) => void;
  onInvite: () => void;
  onSettings: () => void;
  onOpenChange: (open: boolean) => void;
  onNavigate: () => void;
};

type NavItemProps = {
  section: NavSection;
  pathname: string | null;
  collapsed: boolean;
  navLayoutId: string;
  onNavigate: () => void;
};

function NavItem({
  section,
  pathname,
  collapsed,
  navLayoutId,
  onNavigate,
}: NavItemProps): React.JSX.Element {
  const active = isSectionActive(pathname, section);
  const Icon = section.icon;
  const childHref = active ? activeChildHref(pathname, section) : null;
  const showChildren = active && !collapsed && (section.children?.length ?? 0) > 1;
  const badgeLabel =
    section.badge !== undefined ? `${section.label}, ${section.badge} drafts to certify` : section.label;

  const link = (
    <motion.div className="relative" whileTap={{ scale: 0.98 }} transition={NAV_MOTION}>
      {active ? (
        <motion.div
          layoutId={navLayoutId}
          className="absolute inset-0 rounded-[8px] bg-selected"
          transition={NAV_MOTION}
          aria-hidden
        >
          <span className="absolute inset-y-2 left-0 w-[3px] rounded-r-full bg-brand" />
        </motion.div>
      ) : null}
      <Link
        href={section.href}
        onClick={onNavigate}
        aria-current={active && !childHref ? "page" : undefined}
        aria-label={collapsed ? badgeLabel : undefined}
        className={cn(
          "cv-transition relative z-10 flex h-9 w-full items-center rounded-[8px] text-[13.5px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          collapsed ? "justify-center px-0" : "gap-3 px-3",
          active
            ? "font-semibold text-selected-text"
            : "font-medium text-sidebar-text hover:bg-sidebar-surface hover:text-sidebar-text-light",
        )}
      >
        <Icon className="h-[18px] w-[18px] shrink-0" strokeWidth={active ? 2.1 : 1.8} aria-hidden />
        {!collapsed ? <span className="min-w-0 flex-1 truncate">{section.label}</span> : null}
        {section.badge !== undefined ? (
          collapsed ? (
            <span
              className="absolute right-1.5 top-1 min-w-[16px] rounded-full bg-warning-bg px-1 text-center text-[10px] font-semibold leading-4 text-warning-text tabular-nums"
              aria-hidden
            >
              {badgeText(section.badge)}
            </span>
          ) : (
            <span
              className="min-w-[22px] rounded-full bg-warning-bg px-1.5 py-0.5 text-center text-[11px] font-semibold leading-none text-warning-text tabular-nums"
              aria-label={`${section.badge} drafts to certify`}
            >
              {badgeText(section.badge)}
            </span>
          )
        ) : null}
      </Link>
    </motion.div>
  );

  return (
    <li>
      {collapsed ? (
        <Tooltip>
          <TooltipTrigger asChild>{link}</TooltipTrigger>
          <TooltipContent side="right">{badgeLabel}</TooltipContent>
        </Tooltip>
      ) : (
        link
      )}
      {showChildren ? (
        <ul className="mb-1 ml-[21px] mt-1 space-y-0.5 border-l border-sidebar-border pl-3">
          {section.children!.map((child) => {
            const childActive = child.href === childHref;
            return (
              <li key={child.href}>
                <Link
                  href={child.href}
                  onClick={onNavigate}
                  aria-current={childActive ? "page" : undefined}
                  className={cn(
                    "cv-transition flex h-8 items-center gap-2 rounded-[7px] px-2.5 text-[13px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    childActive
                      ? "bg-surface-card font-semibold text-text-primary shadow-[0_1px_2px_rgba(24,35,33,0.06)]"
                      : "text-sidebar-text hover:bg-sidebar-surface hover:text-sidebar-text-light",
                  )}
                >
                  <span className="min-w-0 flex-1 truncate">{child.label}</span>
                  {child.badge !== undefined ? (
                    <span className="text-[11px] font-semibold tabular-nums text-warning-text">
                      {badgeText(child.badge)}
                    </span>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>
      ) : null}
    </li>
  );
}

function NavGroup({
  label,
  sections,
  ...rest
}: Omit<NavItemProps, "section"> & {
  label?: string;
  sections: NavSection[];
}): React.JSX.Element | null {
  if (sections.length === 0) return null;
  return (
    <div className="space-y-1">
      {label ? (
        rest.collapsed ? (
          <div className="mx-3 my-2 h-px bg-sidebar-hairline" aria-hidden />
        ) : (
          <p className="px-3 pb-1 pt-3 text-[11px] font-semibold uppercase tracking-[0.06em] text-sidebar-muted">
            {label}
          </p>
        )
      ) : null}
      <ul className="space-y-0.5" aria-label={label}>
        {sections.map((section) => (
          <NavItem key={section.href} section={section} {...rest} />
        ))}
      </ul>
    </div>
  );
}

function AppSidebarPanel({
  userEmail,
  userName,
  userRole,
  activeWorkspaceId,
  activeWorkspace,
  workspaceList,
  workspaces,
  teamMembers,
  teamLoading,
  reviewQueueCount,
  pathname,
  collapsed,
  navLayoutId,
  onToggleCollapse,
  onSelectWorkspace,
  onInvite,
  onSettings,
  onOpenChange,
  onNavigate,
}: AppSidebarPanelProps): React.JSX.Element {
  const nav = useMemo(
    () =>
      buildNav({
        role: userRole,
        draftCount: reviewQueueCount,
        demoEnabled: isRelease1DemoEnabled(),
      }),
    [userRole, reviewQueueCount],
  );

  const roleLabel =
    userRole && userRole in ROLE_CONFIG
      ? ROLE_CONFIG[userRole as WorkspaceRoleKey].label // CAST: membership checked with `in` above
      : "Member";

  const itemProps = { pathname, collapsed, navLayoutId, onNavigate };
  const displayName = userName || userEmail || "User";

  return (
    <MotionConfig reducedMotion="user">
      <div className="flex h-full flex-col bg-sidebar-bg font-sans">
        <div
          className={cn(
            "flex h-[var(--cv-header-height)] shrink-0 items-center",
            collapsed ? "justify-center px-2" : "gap-2 px-4",
          )}
        >
          {!collapsed ? (
            <Link
              href="/dashboard"
              className="flex min-w-0 items-center gap-2.5 rounded-[8px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={onNavigate}
            >
              <span
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-brand text-[12px] font-bold text-white"
                aria-hidden
              >
                CV
              </span>
              <span className="truncate text-[15px] font-semibold tracking-[-0.01em] text-sidebar-text-bright">
                ComplyVault
              </span>
            </Link>
          ) : null}
          {onToggleCollapse ? (
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className={cn(
                    "h-8 w-8 shrink-0 text-sidebar-muted hover:bg-sidebar-surface hover:text-sidebar-text-light",
                    !collapsed && "ml-auto",
                  )}
                  onClick={onToggleCollapse}
                  aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
                >
                  {collapsed ? (
                    <PanelLeftOpen className="h-[18px] w-[18px]" />
                  ) : (
                    <PanelLeftClose className="h-[18px] w-[18px]" />
                  )}
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">
                {collapsed ? "Expand sidebar" : "Collapse sidebar"}
              </TooltipContent>
            </Tooltip>
          ) : null}
        </div>

        {!collapsed ? (
          activeWorkspaceId && workspaces.length > 0 && activeWorkspace ? (
            <WorkspaceDropdown
              activeWorkspace={activeWorkspace}
              workspaces={workspaceList}
              teamMembers={teamMembers}
              teamLoading={teamLoading}
              onSelectWorkspace={onSelectWorkspace}
              onInvite={onInvite}
              onSettings={onSettings}
              canInviteTeam={userRole === "OWNER_CCO"}
              onOpenChange={onOpenChange}
            />
          ) : (
            <div className="mx-3 mb-2">
              <Link
                href="/workspaces/new"
                className="cv-transition block rounded-[10px] border border-sidebar-border bg-surface-card px-3 py-2 text-center text-[13px] font-semibold text-text-primary hover:border-sidebar-active-border"
                onClick={onNavigate}
              >
                Create workspace
              </Link>
            </div>
          )
        ) : activeWorkspace ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <span
                className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-[8px] bg-selected text-[11px] font-bold text-selected-text"
                tabIndex={0}
                aria-label={`Firm: ${activeWorkspace.name}`}
              >
                {activeWorkspace.initials.slice(0, 2).toUpperCase()}
              </span>
            </TooltipTrigger>
            <TooltipContent side="right">{activeWorkspace.name}</TooltipContent>
          </Tooltip>
        ) : null}

        <nav
          aria-label="Primary"
          className={cn("flex-1 overflow-y-auto pb-3", collapsed ? "px-2" : "px-3")}
        >
          <NavGroup sections={nav.primary} {...itemProps} />
          <NavGroup label="Release 1 demo" sections={nav.demo} {...itemProps} />
        </nav>

        <div className={cn("shrink-0 pb-2", collapsed ? "px-2" : "px-3")}>
          <NavGroup label="Administration" sections={nav.admin} {...itemProps} />
        </div>

        <div className="shrink-0 border-t border-sidebar-hairline">
          {collapsed ? (
            <div className="flex flex-col items-center gap-2 p-2">
              <Tooltip>
                <TooltipTrigger asChild>
                  <span
                    className="flex h-8 w-8 shrink-0 cursor-default items-center justify-center rounded-full bg-selected text-[11px] font-semibold text-selected-text"
                    tabIndex={0}
                    aria-label={`${displayName}, ${roleLabel}`}
                  >
                    {initials(userName, userEmail)}
                  </span>
                </TooltipTrigger>
                <TooltipContent side="right">
                  {displayName} · {roleLabel}
                </TooltipContent>
              </Tooltip>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0 text-sidebar-muted hover:bg-sidebar-surface hover:text-sidebar-text-light"
                    onClick={() => void signOut({ callbackUrl: "/auth/signin" })}
                    aria-label="Sign out"
                  >
                    <LogOut className="h-[18px] w-[18px]" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="right">Sign out</TooltipContent>
              </Tooltip>
            </div>
          ) : (
            <div className="flex items-center gap-2.5 px-4 py-3">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-selected text-[11px] font-semibold text-selected-text">
                {initials(userName, userEmail)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[13px] font-medium text-sidebar-text-light">
                  {displayName}
                </div>
                <div className="truncate text-[12px] text-sidebar-muted">{roleLabel}</div>
              </div>
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 shrink-0 text-sidebar-muted hover:bg-sidebar-surface hover:text-sidebar-text-light"
                    onClick={() => void signOut({ callbackUrl: "/auth/signin" })}
                    aria-label="Sign out"
                  >
                    <LogOut className="h-[17px] w-[17px]" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="top">Sign out</TooltipContent>
              </Tooltip>
            </div>
          )}
        </div>
      </div>
    </MotionConfig>
  );
}

export function AppSidebar({
  userEmail,
  userName,
  userRole,
  activeWorkspaceId,
  workspaces,
  reviewQueueCount = 0,
}: AppSidebarProps): React.JSX.Element {
  const pathname = usePathname();
  const router = useRouter();
  const { collapsed, toggleCollapsed } = useSidebar();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([]);
  const [teamLoading, setTeamLoading] = useState(true);

  const workspaceList = useMemo(
    () => workspaces.map(workspaceDtoToWorkspace),
    [workspaces],
  );

  const activeWorkspace = useMemo(() => {
    const dto =
      workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0];
    return dto ? workspaceDtoToWorkspace(dto) : null;
  }, [workspaces, activeWorkspaceId]);

  const loadTeam = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (!activeWorkspaceId) {
        return;
      }
      if (!opts?.silent) {
        setTeamLoading(true);
      }
      try {
        const data = await fetchTeamMembers(activeWorkspaceId);
        setTeamMembers(data);
      } catch {
        setTeamMembers([]);
      } finally {
        if (!opts?.silent) {
          setTeamLoading(false);
        }
      }
    },
    [activeWorkspaceId],
  );

  useEffect(() => {
    void loadTeam();
  }, [loadTeam]);

  useEffect(() => {
    const id = window.setInterval(
      () => void loadTeam({ silent: true }),
      30_000,
    );
    return () => window.clearInterval(id);
  }, [loadTeam]);

  const onSelectWorkspace = useCallback(
    async (ws: Workspace) => {
      if (ws.id === activeWorkspaceId) {
        return;
      }
      try {
        const res = await fetch("/api/workspaces/switch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ workspaceId: ws.id }),
        });
        if (!res.ok) {
          toast.error("Could not switch workspace");
          return;
        }
        router.refresh();
      } catch {
        toast.error("Could not switch workspace");
      }
    },
    [activeWorkspaceId, router],
  );

  const onInvite = useCallback(() => {
    router.push(`/workspaces/${activeWorkspaceId}/invite`);
  }, [activeWorkspaceId, router]);

  const onSettings = useCallback(() => {
    router.push("/settings/workspace");
  }, [router]);

  const onDropdownOpenChange = useCallback(
    (open: boolean) => {
      if (open) {
        void loadTeam({ silent: true });
      }
    },
    [loadTeam],
  );

  const closeMobileMenu = useCallback(() => {
    setMobileMenuOpen(false);
  }, []);

  const basePanelProps: Omit<
    AppSidebarPanelProps,
    "collapsed" | "onToggleCollapse" | "navLayoutId"
  > = {
    userEmail,
    userName,
    userRole,
    activeWorkspaceId,
    activeWorkspace,
    workspaceList,
    workspaces,
    teamMembers,
    teamLoading,
    reviewQueueCount,
    pathname,
    onSelectWorkspace,
    onInvite,
    onSettings,
    onOpenChange: onDropdownOpenChange,
    onNavigate: closeMobileMenu,
  };

  return (
    <>
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 hidden flex-col border-r border-sidebar-edge transition-[width] duration-200 ease-out motion-reduce:transition-none lg:flex",
          collapsed
            ? "w-[var(--cv-sidebar-collapsed-width)]"
            : "w-[var(--cv-sidebar-width)]",
        )}
      >
        <AppSidebarPanel
          {...basePanelProps}
          collapsed={collapsed}
          navLayoutId="sidebar-nav-active-desktop"
          onToggleCollapse={toggleCollapsed}
        />
      </aside>

      <div className="fixed left-0 top-0 z-50 lg:hidden">
        <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
          <SheetTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="m-2 h-10 w-10 text-text-primary"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </Button>
          </SheetTrigger>
          <SheetContent
            side="left"
            className="w-[var(--cv-sidebar-width)] border-sidebar-edge bg-sidebar-bg p-0"
          >
            <SheetTitle className="sr-only">Navigation</SheetTitle>
            <AppSidebarPanel
              {...basePanelProps}
              collapsed={false}
              navLayoutId="sidebar-nav-active-mobile"
            />
          </SheetContent>
        </Sheet>
      </div>
    </>
  );
}
