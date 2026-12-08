"use client";

import { PageError } from "~/components/layout/page-error";

export default function ClientsError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}): React.JSX.Element {
  return (
    <PageError
      title="Clients couldn't be loaded"
      description="The client list is unavailable right now. Try again, or find a client from the interaction log."
      logLabel="Clients"
      digest={error.digest}
      reset={reset}
    />
  );
}
