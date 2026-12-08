function Card({ className }: { className: string }): React.JSX.Element {
  return (
    <div className={`space-y-3 rounded-card border border-surface-border bg-surface-card p-5 ${className}`}>
      <div className="h-4 w-40 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
      <div className="h-7 w-24 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
      <div className="h-20 w-full animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
    </div>
  );
}

export default function ReportingLoading(): React.JSX.Element {
  return (
    <div className="min-h-0 bg-surface-page px-4 py-6 sm:px-6 lg:py-8">
      <div className="mx-auto w-full max-w-[1240px] space-y-6" role="status" aria-label="Loading reporting">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <div className="h-7 w-36 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
            <div className="h-4 w-80 max-w-full animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
          </div>
          <div className="h-8 w-36 animate-pulse rounded-[10px] bg-surface-muted motion-reduce:animate-none" />
        </div>
        <Card className="min-h-[140px]" />
        <div className="grid gap-4 lg:grid-cols-2">
          <Card className="min-h-[220px]" />
          <Card className="min-h-[220px]" />
          <Card className="min-h-[180px]" />
          <Card className="min-h-[180px]" />
        </div>
        <Card className="min-h-[240px]" />
      </div>
    </div>
  );
}
