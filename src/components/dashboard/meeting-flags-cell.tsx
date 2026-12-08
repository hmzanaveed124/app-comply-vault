import { Flag } from "lucide-react";
import { dashboardColors } from "~/lib/dashboard-colors";

type MeetingFlagsCellProps = {
  /** Open findings only — closed findings are not counted. */
  flagCount: number;
};

export function MeetingFlagsCell({ flagCount }: MeetingFlagsCellProps): React.JSX.Element {
  if (flagCount === 0) {
    return <span className="text-[13px] text-text-secondary">No open findings</span>;
  }

  const colorClass = flagCount >= 5 ? "text-semantic-danger" : "text-semantic-warning";
  const stroke = flagCount >= 5 ? dashboardColors.semanticDanger : dashboardColors.semanticWarning;

  return (
    <span className={`inline-flex items-center gap-1 text-[13px] font-semibold ${colorClass}`}>
      <Flag className="h-3.5 w-3.5 shrink-0" style={{ stroke }} aria-hidden />
      {flagCount}
      <span className="sr-only"> open finding{flagCount === 1 ? "" : "s"}</span>
    </span>
  );
}
