"use client";

export default function ReviewPlaybookError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}): React.ReactElement {
  return (
    <div className="flex min-h-[50vh] flex-col items-center justify-center gap-3 p-6">
      <h2 className="text-lg font-semibold text-text-primary">
        Could not load Review Playbook
      </h2>
      <p className="max-w-md text-center text-sm text-text-secondary">
        An unexpected error occurred while loading firm review instructions.
        Try again, or open Daily review if you need to continue operational
        work.
      </p>
      <button
        type="button"
        onClick={reset}
        className="rounded-md bg-brand px-3 py-2 text-sm text-white"
      >
        Retry
      </button>
    </div>
  );
}
