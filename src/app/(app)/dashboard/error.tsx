"use client";

import { PageError } from "~/components/layout/page-error";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}): React.JSX.Element {
  return (
    <PageError
      title="Home couldn't be loaded"
      description="Your briefing and review queue are unavailable right now. Nothing has changed in your records. Try again, or open the priority inbox from the sidebar."
      logLabel="Home"
      digest={error.digest}
      reset={reset}
    />
  );
}
