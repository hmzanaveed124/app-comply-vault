"use client";

import { useEffect } from "react";
import Link from "next/link";
import { AlertCircle } from "lucide-react";

type PageErrorProps = {
  title: string;
  description: string;
  /** Logged with the digest only — never the error message, which may contain record data. */
  logLabel: string;
  digest?: string;
  reset: () => void;
};

export function PageError({
  title,
  description,
  logLabel,
  digest,
  reset,
}: PageErrorProps): React.JSX.Element {
  useEffect(() => {
    console.error(`${logLabel} error`, digest ?? "no-digest");
  }, [logLabel, digest]);

  return (
    <div className="min-h-0 bg-surface-page px-4 py-8 sm:px-6">
      <div
        role="alert"
        className="mx-auto max-w-lg rounded-card border border-surface-border bg-surface-card p-6"
      >
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-danger-text" aria-hidden />
          <div>
            <h1 className="text-[16px] font-semibold text-text-primary">{title}</h1>
            <p className="mt-1.5 text-[13.5px] text-text-secondary">{description}</p>
          </div>
        </div>
        <div className="mt-5 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={reset}
            className="cv-transition rounded-[8px] bg-brand px-3.5 py-2 text-[13px] font-semibold text-white hover:bg-brand-mid focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            Try again
          </button>
          <Link
            href="/dashboard"
            className="cv-transition rounded-[8px] border border-surface-border px-3.5 py-2 text-[13px] font-medium text-text-primary hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            Go to Home
          </Link>
        </div>
      </div>
    </div>
  );
}
