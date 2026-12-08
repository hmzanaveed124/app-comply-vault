import { cn } from "~/lib/utils";

function Bar({ className }: { className?: string }): React.JSX.Element {
  return (
    <div
      className={cn("animate-pulse rounded bg-surface-muted motion-reduce:animate-none", className)}
    />
  );
}

export function QueueSkeleton(): React.JSX.Element {
  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(320px,380px)]" aria-hidden>
      <div className="rounded-card border border-surface-border bg-surface-card">
        <div className="space-y-2 px-5 pb-3 pt-4">
          <Bar className="h-4 w-28" />
          <Bar className="h-3 w-56" />
        </div>
        <div className="divide-y divide-surface-border border-t border-surface-border">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="space-y-2 px-5 py-4">
              <Bar className="h-3 w-40" />
              <Bar className="h-4 w-4/5" />
              <Bar className="h-3 w-48" />
            </div>
          ))}
        </div>
      </div>
      <div className="space-y-3 rounded-card border border-surface-border bg-surface-card p-5">
        <Bar className="h-4 w-40" />
        <Bar className="h-6 w-32" />
        <Bar className="h-2 w-full" />
        <Bar className="h-3 w-full" />
        <Bar className="h-3 w-5/6" />
      </div>
    </div>
  );
}

export function HomeSkeleton(): React.JSX.Element {
  return (
    <div className="mx-auto w-full max-w-[1240px] space-y-6" role="status" aria-label="Loading home">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <Bar className="h-7 w-28" />
          <Bar className="h-4 w-72" />
        </div>
        <Bar className="h-9 w-64 rounded-[10px]" />
      </div>
      <div className="space-y-3 rounded-card border border-brand/10 bg-briefing p-6 sm:p-8">
        <Bar className="h-3 w-24 bg-surface-card" />
        <Bar className="h-7 w-3/5 bg-surface-card" />
        <Bar className="h-4 w-2/5 bg-surface-card" />
        <div className="flex gap-3 pt-3">
          <Bar className="h-10 w-36 rounded-[10px] bg-surface-card" />
          <Bar className="h-10 w-32 rounded-[10px] bg-surface-card" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-px overflow-hidden rounded-card border border-surface-border bg-surface-border sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="space-y-2 bg-surface-card px-4 py-3.5">
            <Bar className="h-3 w-24" />
            <Bar className="h-6 w-10" />
            <Bar className="h-3 w-16" />
          </div>
        ))}
      </div>
      <QueueSkeleton />
      <div className="space-y-3 rounded-card border border-surface-border bg-surface-card p-5">
        <Bar className="h-4 w-40" />
        {[0, 1, 2, 3, 4].map((i) => (
          <Bar key={i} className="h-10 w-full" />
        ))}
      </div>
    </div>
  );
}
