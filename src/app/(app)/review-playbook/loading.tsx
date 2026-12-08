export default function ReviewPlaybookLoading(): React.ReactElement {
  return (
    <div className="flex min-h-[calc(100vh-3.5rem)] flex-col gap-4 p-6">
      <div className="h-8 w-56 animate-pulse rounded bg-surface-muted" />
      <div className="h-4 w-96 max-w-full animate-pulse rounded bg-surface-muted" />
      <div className="mt-4 h-10 w-full max-w-xl animate-pulse rounded bg-surface-muted" />
      <div className="mt-6 grid gap-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-14 animate-pulse rounded-lg bg-surface-muted"
          />
        ))}
      </div>
    </div>
  );
}
