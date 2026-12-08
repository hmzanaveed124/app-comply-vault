import {
  BriefcaseBusiness,
  CheckSquare,
  Compass,
  FileCheck2,
  FileText,
  Home,
  Mail,
  PlugZap,
  ScrollText,
  ShieldCheck,
  SlidersHorizontal,
  Users,
  UsersRound,
  Video,
  type LucideIcon,
} from "lucide-react";

export type NavLink = {
  href: string;
  label: string;
  /** Extra route prefixes that belong to this link (segment-aware). */
  match?: string[];
  badge?: number;
};

export type NavSection = NavLink & {
  icon: LucideIcon;
  /** Contextual sub-navigation, shown when the section is active. */
  children?: NavLink[];
};

export type NavGroups = {
  primary: NavSection[];
  admin: NavSection[];
  demo: NavSection[];
};

export type NavInput = {
  role: string | null | undefined;
  draftCount: number;
  demoEnabled: boolean;
};

/** True when `pathname` is `prefix` or a descendant segment of it. */
export function matchesRoute(pathname: string | null, prefix: string): boolean {
  if (!pathname) return false;
  const base = prefix.split("?")[0] ?? prefix;
  return pathname === base || pathname.startsWith(`${base}/`);
}

function linkMatches(pathname: string | null, link: NavLink): boolean {
  return [link.href, ...(link.match ?? [])].some((p) => matchesRoute(pathname, p));
}

export function isSectionActive(pathname: string | null, section: NavSection): boolean {
  if (linkMatches(pathname, section)) return true;
  return (section.children ?? []).some((child) => linkMatches(pathname, child));
}

/** Most specific active child, so `/dashboard/reporting` doesn't also light up `/dashboard`. */
export function activeChildHref(
  pathname: string | null,
  section: NavSection,
): string | null {
  const hits = (section.children ?? []).filter((child) => linkMatches(pathname, child));
  hits.sort((a, b) => b.href.length - a.href.length);
  return hits[0]?.href ?? null;
}

export function buildNav({ role, draftCount, demoEnabled }: NavInput): NavGroups {
  const isCco = role === "OWNER_CCO";
  const isCompliance = isCco || role === "MEMBER";
  const draftBadge = draftCount > 0 ? draftCount : undefined;

  const primary: NavSection[] = [
    {
      href: "/dashboard",
      label: "Home",
      icon: Home,
      children: [
        { href: "/dashboard", label: "Briefing" },
        { href: "/dashboard/reporting", label: "Reporting" },
      ],
    },
    { href: "/onboarding", label: "Getting started", icon: Compass },
    {
      href: "/interaction-log",
      label: "Meetings",
      icon: Video,
      badge: draftBadge,
      match: ["/meetings", "/communications", "/mailbox"],
      children: [
        { href: "/interaction-log", label: "Interaction log", match: ["/meetings"] },
        { href: "/review", label: "Drafts to certify", badge: draftBadge },
        { href: "/upload", label: "Upload meeting" },
      ],
    },
    {
      href: "/review-session",
      label: "Review",
      icon: CheckSquare,
      match: ["/findings", "/firms"],
      children: [
        { href: "/review-session", label: "Daily review" },
        { href: "/priority-inbox", label: "Priority escalations", match: ["/findings"] },
        { href: "/supervision", label: "Supervision", match: ["/firms"] },
      ],
    },
    { href: "/clients", label: "Clients", icon: UsersRound },
    { href: "/audit-packs", label: "Evidence", icon: FileCheck2 },
  ];

  const admin: NavSection[] = [
    ...(isCompliance
      ? [
          {
            href: "/review-playbook",
            label: "Review Playbook",
            icon: SlidersHorizontal,
            match: ["/compliance-cockpit"],
          },
        ]
      : []),
    ...(isCco
      ? [
          { href: "/integrations", label: "Integrations", icon: PlugZap },
          { href: "/audit-logs", label: "Audit logs", icon: ScrollText },
          { href: "/settings", label: "Team & settings", icon: Users, match: ["/workspaces"] },
        ]
      : []),
  ];

  const demo: NavSection[] = demoEnabled
    ? [
        { href: "/needs-attention", label: "Needs attention", icon: ShieldCheck },
        ...(isCco
          ? [{ href: "/document-request", label: "Document request", icon: Mail }]
          : []),
        { href: "/candidate-pack", label: "Candidate pack", icon: FileText },
        ...(isCco
          ? [{ href: "/partner/portfolio", label: "Partner portfolio", icon: BriefcaseBusiness }]
          : []),
      ]
    : [];

  return { primary, admin, demo };
}

export type Breadcrumb = { label: string; href?: string };

/** Page context for the top bar, derived from the same nav config. */
export function breadcrumbsFor(pathname: string | null, nav: NavGroups): Breadcrumb[] {
  const all = [...nav.primary, ...nav.admin, ...nav.demo];
  const section = all.find((s) => isSectionActive(pathname, s));
  if (!section) return [];
  const crumbs: Breadcrumb[] = [{ label: section.label, href: section.href }];
  const childHref = activeChildHref(pathname, section);
  const child = section.children?.find((c) => c.href === childHref);
  if (child && child.href !== section.href) {
    crumbs.push({ label: child.label, href: child.href });
  }
  const leafHref = child?.href ?? section.href;
  if (pathname && pathname !== leafHref) {
    if (/^\/meetings\/[^/]+/.test(pathname)) crumbs.push({ label: "Meeting" });
    else if (/^\/findings\/[^/]+/.test(pathname)) crumbs.push({ label: "Finding" });
    else if (/^\/clients\/[^/]+/.test(pathname)) crumbs.push({ label: "Client" });
    else if (/^\/communications\/threads\//.test(pathname)) crumbs.push({ label: "Thread" });
  }
  return crumbs;
}
