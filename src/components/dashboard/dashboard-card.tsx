import Link from "next/link";
import { cn } from "~/lib/utils";

type DashboardCardProps = {
  title: string;
  /** One-line scope or definition shown under the title */
  description?: string;
  /** Optional right-aligned link in the card header */
  link?: { href: string; label: string };
  /** Larger title for section-level cards (tables) */
  emphasized?: boolean;
  className?: string;
  bodyClassName?: string;
  children: React.ReactNode;
};

export function DashboardCard({
  title,
  description,
  link,
  emphasized = false,
  className,
  bodyClassName,
  children,
}: DashboardCardProps): React.JSX.Element {
  return (
    <section className={cn("rounded-card border border-surface-border bg-surface-card", className)}>
      <div className="flex items-start justify-between gap-3 px-5 pt-4">
        <div className="min-w-0">
          <h2
            className={cn(
              "font-semibold text-text-primary",
              emphasized ? "text-[16px]" : "text-[14px]",
            )}
          >
            {title}
          </h2>
          {description ? (
            <p className="mt-0.5 text-[12px] text-text-secondary">{description}</p>
          ) : null}
        </div>
        {link ? (
          <Link
            href={link.href}
            className="shrink-0 rounded-[4px] text-[13px] font-semibold text-selected-text hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {link.label}
          </Link>
        ) : null}
      </div>
      <div className={cn("px-5 pb-5 pt-3.5", bodyClassName)}>{children}</div>
    </section>
  );
}

type MetricProps = {
  value: React.ReactNode;
  unit?: string;
  delta?: { text: string; tone: "good" | "bad" };
};

export function Metric({ value, unit, delta }: MetricProps): React.JSX.Element {
  return (
    <div className="flex flex-wrap items-baseline gap-1.5">
      <span className="text-[26px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-text-primary">
        {value}
      </span>
      {unit ? <span className="text-[13px] text-text-secondary">{unit}</span> : null}
      {delta ? (
        <span
          className={cn(
            "ml-1 text-[12px] font-semibold",
            delta.tone === "bad" ? "text-warning-text" : "text-selected-text",
          )}
        >
          {delta.text}
        </span>
      ) : null}
    </div>
  );
}
