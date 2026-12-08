export default function ClientsLoading(): React.JSX.Element {
  return (
    <div className="min-h-0 bg-surface-page px-4 py-6 sm:px-6 lg:py-8">
      <div className="mx-auto w-full max-w-[1240px] space-y-6" role="status" aria-label="Loading clients">
        <div className="space-y-2">
          <div className="h-7 w-32 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
          <div className="h-4 w-96 max-w-full animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
        </div>
        <div className="overflow-hidden rounded-card border border-surface-border bg-surface-card">
          <div className="h-10 border-b border-surface-border bg-surface-muted/50" />
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div key={i} className="flex items-center gap-6 border-b border-surface-border px-5 py-3.5 last:border-b-0">
              <div className="h-4 w-48 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
              <div className="h-3 w-28 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
              <div className="ml-auto h-3 w-10 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
              <div className="h-3 w-24 animate-pulse rounded bg-surface-muted motion-reduce:animate-none" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
