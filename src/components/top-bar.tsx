"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo } from "react";
import { ChevronRight } from "lucide-react";
import { ThemeToggle } from "~/theme/provider";
import { AskEntry } from "~/components/assistant/ask-entry";
import { UserMenu } from "~/components/user-menu";
import { NotificationBellButton } from "~/components/notification-bell-button";
import { NotificationsProvider } from "~/components/notifications-provider";
import { breadcrumbsFor, buildNav } from "~/components/layout/nav-config";
import { isRelease1DemoEnabled } from "~/lib/feature-flags";

interface TopBarProps {
  userEmail?: string | null;
  userName?: string | null;
  userImage?: string | null;
  userRole?: string | null;
  billingStatus?: string | null;
}

export function TopBar({
  userEmail,
  userName,
  userImage,
  userRole,
  billingStatus,
}: TopBarProps): React.JSX.Element {
  const pathname = usePathname();
  const crumbs = useMemo(
    () =>
      breadcrumbsFor(
        pathname,
        buildNav({ role: userRole, draftCount: 0, demoEnabled: isRelease1DemoEnabled() }),
      ),
    [pathname, userRole],
  );

  return (
    <NotificationsProvider>
      <div className="h-[var(--cv-header-height)] w-full border-b border-surface-border bg-surface-card/95 backdrop-blur supports-[backdrop-filter]:bg-surface-card/85">
        <div className="flex h-[var(--cv-header-height)] items-center gap-3 pl-14 pr-3 sm:pr-5 lg:px-6">
          <nav aria-label="Breadcrumb" className="hidden min-w-0 shrink md:block">
            <ol className="flex min-w-0 items-center gap-1 text-[13px]">
              {crumbs.map((crumb, i) => {
                const last = i === crumbs.length - 1;
                return (
                  <li key={`${crumb.label}-${i}`} className="flex min-w-0 items-center gap-1">
                    {i > 0 ? (
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-text-muted" aria-hidden />
                    ) : null}
                    {last || !crumb.href ? (
                      <span
                        className="truncate font-semibold text-text-primary"
                        aria-current={last ? "page" : undefined}
                      >
                        {crumb.label}
                      </span>
                    ) : (
                      <Link
                        href={crumb.href}
                        className="cv-transition truncate rounded-[4px] text-text-secondary hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        {crumb.label}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
          <div className="flex min-w-0 flex-1 justify-center md:justify-end lg:justify-center">
            <AskEntry />
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <ThemeToggle />
            <NotificationBellButton />
            <UserMenu
              userEmail={userEmail}
              userName={userName}
              userImage={userImage}
              userRole={userRole}
              billingStatus={billingStatus}
            />
          </div>
        </div>
      </div>
    </NotificationsProvider>
  );
}
