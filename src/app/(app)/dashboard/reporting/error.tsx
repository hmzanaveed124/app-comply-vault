"use client";

import { PageError } from "~/components/layout/page-error";

export default function ReportingError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}): React.JSX.Element {
  return (
    <PageError
      title="Reporting couldn't be loaded"
      description="Charts and advisor tables are unavailable right now. Your records are unaffected. Try again."
      logLabel="Reporting"
      digest={error.digest}
      reset={reset}
    />
  );
}
