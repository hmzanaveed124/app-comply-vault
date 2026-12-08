"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown, Plus, Settings, Users } from "lucide-react";
import { useClickOutside } from "~/hooks/use-click-outside";
import type { TeamMember, Workspace } from "~/lib/types";
import { cn } from "~/lib/utils";
import { GradientInitialsAvatar } from "~/components/layout/avatar";
import { StatusDot } from "~/components/layout/status-dot";

export type WorkspaceDropdownProps = {
  activeWorkspace: Workspace;
  workspaces: Workspace[];
  teamMembers: TeamMember[];
  /** When true, team section shows a loading line. */
  teamLoading?: boolean;
  onSelectWorkspace: (ws: Workspace) => void;
  onInvite: () => void;
  onSettings: () => void;
  canInviteTeam?: boolean;
  /** Fires when the panel opens or closes (e.g. parent refetch team on open). */
  onOpenChange?: (open: boolean) => void;
};

export function WorkspaceDropdown({
  activeWorkspace,
  workspaces,
  teamMembers,
  teamLoading = false,
  onSelectWorkspace,
  onInvite,
  onSettings,
  canInviteTeam = false,
  onOpenChange,
}: WorkspaceDropdownProps): React.JSX.Element {
  const listboxId = useId();
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);

  const setOpen = (next: boolean): void => {
    setIsOpen(next);
    onOpenChange?.(next);
  };

  useClickOutside(dropdownRef, () => setOpen(false), isOpen);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    function onKey(e: KeyboardEvent): void {
      if (e.key === "Escape") {
        setOpen(false);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [isOpen]);

  const onlineCount = teamMembers.filter((t) => t.status === "online").length;

  const triggerInitials = activeWorkspace.initials.slice(0, 2).toUpperCase();
  const clientLine =
    activeWorkspace.clientCount === 1
      ? "1 RIA client"
      : `${activeWorkspace.clientCount} RIA clients`;

  return (
    <div ref={dropdownRef} className="relative mx-3 mb-2">
      <button
        type="button"
        className={cn(
          "cv-transition flex w-full cursor-pointer items-center gap-2.5 rounded-[10px] border bg-surface-card px-2.5 py-2 text-left font-sans focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          isOpen
            ? "border-sidebar-open-border"
            : "border-sidebar-border hover:border-sidebar-active-border",
        )}
        title={activeWorkspace.name}
        aria-label={`Firm: ${activeWorkspace.name}. Switch firm`}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        aria-controls={isOpen ? listboxId : undefined}
        onClick={() => setOpen(!isOpen)}
      >
        <div
          className={cn(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-[7px] bg-selected text-[11px] font-bold leading-none text-selected-text",
          )}
        >
          {triggerInitials}
        </div>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-semibold leading-tight text-sidebar-text-light">
            {activeWorkspace.name}
          </div>
          <div className="mt-0.5 truncate text-[11.5px] font-normal leading-tight text-sidebar-muted">{clientLine}</div>
        </div>
        <ChevronDown
          className={cn(
            "h-[14px] w-[14px] shrink-0 text-sidebar-muted transition-transform duration-200 [&>path]:stroke-[2]",
            isOpen && "rotate-180",
          )}
          aria-hidden
        />
      </button>

      {isOpen ? (
        <div
          id={listboxId}
          className="workspace-dropdown-panel absolute left-0 right-0 top-[calc(100%+6px)] z-50 max-h-[min(70vh,520px)] overflow-y-auto rounded-[12px] border border-surface-border bg-surface-card shadow-[0_12px_32px_rgba(24,35,33,0.12)]"
          role="presentation"
        >
          <div className="px-2.5 pb-1.5 pt-2.5">
            <div
              className="px-1 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-text-secondary"
              id={`${listboxId}-ws-label`}
            >
              Workspaces
            </div>
            <div className="flex flex-col gap-2" role="listbox" aria-labelledby={`${listboxId}-ws-label`}>
              {workspaces.map((ws) => {
                const isCurrent = ws.id === activeWorkspace.id;
                return (
                  <button
                    key={ws.id}
                    type="button"
                    role="option"
                    aria-selected={isCurrent}
                    className={cn(
                      "cv-transition flex w-full cursor-pointer items-center gap-2 rounded-[8px] border-0 px-2 py-[7px] text-left font-sans focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                      isCurrent
                        ? "bg-selected"
                        : "bg-transparent hover:bg-surface-hover",
                    )}
                    onClick={() => {
                      onSelectWorkspace(ws);
                      setOpen(false);
                    }}
                  >
                    <div
                      className={cn(
                        "flex h-6 w-6 shrink-0 items-center justify-center rounded-[5px] text-[9px] font-bold leading-none",
                        isCurrent ? "bg-brand text-white" : "bg-surface-muted text-text-secondary",
                      )}
                    >
                      {ws.initials.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div
                        className={cn(
                          "break-words text-[13px] leading-tight",
                          isCurrent ? "font-semibold text-text-primary" : "font-normal text-text-primary",
                        )}
                      >
                        {ws.name}
                      </div>
                      <div className="text-[11.5px] font-normal leading-tight text-text-secondary">
                        {ws.clientCount === 1
                          ? `1 client · ${ws.role}`
                          : `${ws.clientCount} clients · ${ws.role}`}
                      </div>
                    </div>
                    {isCurrent ? (
                      <Check className="h-[14px] w-[14px] shrink-0 text-brand" strokeWidth={2.5} aria-hidden />
                    ) : (
                      <span className="w-[14px] shrink-0" aria-hidden />
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mx-2.5 my-0.5 h-px shrink-0 bg-surface-border" aria-hidden />

          <div className="px-2.5 pb-2 pt-1">
            <div className="flex items-center justify-between px-1 pb-1.5">
              <div className="flex items-center gap-1.5">
                <Users className="h-[15px] w-[15px] text-text-secondary [&>path]:stroke-[2]" aria-hidden />
                <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-text-secondary">
                  Team
                </span>
              </div>
              <span className="text-[11px] font-normal text-text-secondary">
                {teamLoading ? "…" : `${onlineCount} online`}
              </span>
            </div>
            <ul className="flex flex-col gap-0.5" role="list">
              {teamLoading ? (
                <li className="cursor-default px-2 py-2 text-[12px] text-text-secondary">Loading team…</li>
              ) : (
                teamMembers.map((member) => (
                  <li
                    key={member.id}
                    className="flex cursor-default items-center gap-2 rounded-md px-2 py-1.5"
                    role="listitem"
                  >
                    <div className="relative shrink-0">
                      <GradientInitialsAvatar initials={member.initials} avatarColor={member.avatarColor} />
                      <StatusDot status={member.status} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[12.5px] font-medium leading-tight text-text-primary">
                        {member.name}
                      </div>
                      <div className="text-[11px] font-normal text-text-secondary">{member.role}</div>
                    </div>
                    <span className="ml-auto text-right text-[11px] font-normal capitalize text-text-secondary">
                      {member.status}
                    </span>
                  </li>
                ))
              )}
            </ul>
          </div>

          <div className="mx-2.5 my-0.5 h-px shrink-0 bg-surface-border" aria-hidden />

          <div className="px-2.5 py-1 pb-2">
            {canInviteTeam ? (
              <button
                type="button"
                className="flex w-full cursor-pointer items-center gap-1.5 rounded-[6px] border-0 bg-transparent px-2 py-[7px] text-left font-sans text-[12.5px] font-medium text-text-primary cv-transition hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => {
                  onInvite();
                  setOpen(false);
                }}
              >
                <Plus className="h-[14px] w-[14px] shrink-0" strokeWidth={2} aria-hidden />
                Invite team member
              </button>
            ) : null}
            <button
              type="button"
              className="flex w-full cursor-pointer items-center gap-1.5 rounded-[6px] border-0 bg-transparent px-2 py-[7px] text-left font-sans text-[12.5px] font-medium text-text-primary cv-transition hover:bg-surface-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => {
                onSettings();
                setOpen(false);
              }}
            >
              <Settings className="h-[14px] w-[14px] shrink-0" strokeWidth={2} aria-hidden />
              Workspace settings
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
