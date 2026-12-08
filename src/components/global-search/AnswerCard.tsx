"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowUpRight,
  Clock,
  FileSearch,
  Mail,
  RotateCcw,
  Sparkles,
  Video,
} from "lucide-react";
import { TextShimmer } from "~/components/ui/text-shimmer";

import { cn } from "~/lib/utils";

export type AnswerCitation = {
  sourceType?: "MEETING" | "EMAIL";
  meetingId: string;
  threadId?: string;
  messageId?: string;
  contentSha256?: string;
  clientName: string;
  meetingDate: string;
  meetingType: string;
  snippet: string;
  transcriptStartSec?: number;
};

export type AnswerCardProps = {
  question: string;
  state:
    | { kind: "loading" }
    | {
        kind: "answer";
        answer: string;
        citations: AnswerCitation[];
        retrieval: {
          candidatesScanned: number;
          candidatesUsed: number;
          mode: string;
          populationStatement?: string;
        };
        model: string;
        latencyMs: number;
        elements?: Array<{ text: string; provenance: string }>;
      }
    | {
        kind: "honest-miss";
        answer: string;
        missReason?: string;
        missing?: string;
        populationStatement?: string;
      }
    | { kind: "no-evidence"; answer: string }
    | { kind: "rate-limited"; retryAfterSec: number }
    | { kind: "error"; message: string };
  /** Label of the record the question was scoped to, if any. */
  contextLabel?: string;
  onOpenMeeting: (meetingId: string) => void;
  onOpenCitation?: (citation: AnswerCitation) => void;
  onRetry?: () => void;
  className?: string;
};

const LOADING_PHRASES = [
  "Searching meetings…",
  "Reading transcripts…",
  "Checking correspondence…",
  "Drafting an answer from sources…",
] as const;

function formatMeetingDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function formatLatency(ms: number): string {
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function shortHash(hash: string | undefined): string | null {
  if (!hash) return null;
  return `${hash.slice(0, 8)}…`;
}

function formatTimestamp(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}`;
}

function Notice({
  tone,
  icon,
  title,
  children,
}: {
  tone: "neutral" | "warning" | "danger";
  icon: React.ReactNode;
  title: string;
  children?: React.ReactNode;
}): React.JSX.Element {
  return (
    <div
      className={cn(
        "flex gap-2.5 rounded-[10px] border px-3 py-2.5",
        tone === "neutral" && "border-surface-border bg-surface-muted",
        tone === "warning" && "border-warning-border bg-warning-bg",
        tone === "danger" && "border-danger-border bg-danger-bg",
      )}
    >
      <span
        className={cn(
          "mt-0.5 shrink-0",
          tone === "neutral" && "text-text-secondary",
          tone === "warning" && "text-warning-text",
          tone === "danger" && "text-danger-text",
        )}
        aria-hidden
      >
        {icon}
      </span>
      <div className="min-w-0 space-y-1">
        <p className="text-[13.5px] font-semibold text-text-primary">{title}</p>
        {children}
      </div>
    </div>
  );
}

export function AnswerCard({
  question,
  state,
  contextLabel,
  onOpenMeeting,
  onOpenCitation,
  onRetry,
  className,
}: AnswerCardProps): React.JSX.Element {
  const [phraseIdx, setPhraseIdx] = useState(0);

  useEffect(() => {
    if (state.kind !== "loading") return;
    const interval = setInterval(() => {
      setPhraseIdx((i) => (i + 1) % LOADING_PHRASES.length);
    }, 1800);
    return () => clearInterval(interval);
  }, [state.kind]);

  function openCitation(cite: AnswerCitation): void {
    if (onOpenCitation) {
      onOpenCitation(cite);
      return;
    }
    onOpenMeeting(cite.meetingId);
  }

  const retryButton = onRetry ? (
    <button
      type="button"
      onClick={onRetry}
      className="cv-transition mt-1 inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-surface-border bg-surface-card px-3 text-[13px] font-medium text-text-primary hover:border-brand/40 hover:bg-selected focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <RotateCcw className="h-3.5 w-3.5" aria-hidden />
      Retry
    </button>
  ) : null;

  return (
    <article
      className={cn("space-y-3", className)}
      data-slot="ask-answer-card"
      aria-busy={state.kind === "loading"}
    >
      <div className="flex justify-end">
        <div className="max-w-[85%] rounded-[12px] rounded-br-[4px] bg-selected px-3.5 py-2.5">
          <p className="sr-only">Your question</p>
          <p className="whitespace-pre-wrap text-[14px] text-text-primary">{question}</p>
          {contextLabel ? (
            <p className="mt-1 text-[12px] text-selected-text">About: {contextLabel}</p>
          ) : null}
        </div>
      </div>

      <div className="rounded-[12px] border border-surface-border bg-surface-card">
        <div className="px-4 py-3.5 text-[14px] leading-relaxed text-text-primary" aria-live="polite">
          {state.kind === "loading" && (
            <div className="flex items-center gap-2 text-text-secondary">
              <Sparkles className="h-4 w-4 text-brand" aria-hidden />
              <TextShimmer>{LOADING_PHRASES[phraseIdx]}</TextShimmer>
            </div>
          )}

          {state.kind === "answer" && (
            <div className="space-y-2">
              <p className="inline-flex items-center gap-1.5 text-[12px] font-medium text-text-secondary">
                <Sparkles className="h-3.5 w-3.5 text-brand" aria-hidden />
                AI-generated answer · verify against the cited sources
              </p>
              <p className="whitespace-pre-wrap">{state.answer}</p>
              {state.elements?.[0]?.provenance && (
                <p className="text-[12px] text-text-secondary">
                  Provenance: {state.elements[0].provenance.replace(/_/g, " ")}
                </p>
              )}
            </div>
          )}

          {state.kind === "honest-miss" && (
            <Notice
              tone="warning"
              icon={<FileSearch className="h-4 w-4" />}
              title="Not answered — the record isn't in indexed coverage"
            >
              <p className="text-[13px] text-text-secondary">{state.answer}</p>
              {state.missing ? (
                <p className="text-[12.5px] text-text-secondary">Not indexed: {state.missing}</p>
              ) : null}
              <p className="text-[12.5px] text-text-secondary">
                ComplyVault does not infer from nearby material when the underlying record is
                not covered
                {state.missReason ? ` (${state.missReason.replace(/_/g, " ")})` : ""}.
              </p>
            </Notice>
          )}

          {state.kind === "no-evidence" && (
            <Notice
              tone="neutral"
              icon={<FileSearch className="h-4 w-4" />}
              title="No supporting records found"
            >
              <p className="text-[13px] text-text-secondary">{state.answer}</p>
            </Notice>
          )}

          {state.kind === "rate-limited" && (
            <Notice tone="warning" icon={<Clock className="h-4 w-4" />} title="Too many questions">
              <p className="text-[13px] text-text-secondary">
                Try again in about {state.retryAfterSec}s. Your question is kept in the
                composer.
              </p>
              {retryButton}
            </Notice>
          )}

          {state.kind === "error" && (
            <Notice
              tone="danger"
              icon={<AlertCircle className="h-4 w-4" />}
              title="Couldn't generate an answer"
            >
              <p className="text-[13px] text-text-secondary">
                No answer was produced, so nothing here should be relied on. Your question is
                kept in the composer.
              </p>
              {retryButton}
            </Notice>
          )}
        </div>

        {state.kind === "answer" && state.citations.length > 0 && (
          <div className="border-t border-surface-border px-4 py-3">
            <h4 className="text-[12px] font-semibold text-text-secondary">
              Sources ({state.citations.length})
            </h4>
            <ol className="mt-2 space-y-1.5">
              {state.citations.map((cite, index) => {
                const isEmail = cite.sourceType === "EMAIL";
                const key = isEmail
                  ? `email:${cite.threadId ?? cite.meetingId}:${cite.messageId ?? ""}`
                  : `${cite.meetingId}:${cite.transcriptStartSec ?? index}`;
                const hash = shortHash(cite.contentSha256);
                return (
                  <li key={key}>
                    <button
                      type="button"
                      onClick={() => openCitation(cite)}
                      className="cv-transition group flex w-full items-start gap-2.5 rounded-[8px] border border-transparent px-2.5 py-2 text-left hover:border-surface-border hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      aria-label={`Open source ${index + 1}: ${isEmail ? "email" : "meeting"} with ${cite.clientName}, ${formatMeetingDate(cite.meetingDate)}`}
                    >
                      <span className="mt-0.5 flex h-5 min-w-5 items-center justify-center rounded-[6px] bg-surface-muted px-1 text-[11px] font-semibold tabular-nums text-text-secondary">
                        {index + 1}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-[12.5px] text-text-secondary">
                          {isEmail ? (
                            <Mail className="h-3.5 w-3.5" aria-hidden />
                          ) : (
                            <Video className="h-3.5 w-3.5" aria-hidden />
                          )}
                          <span className="font-medium text-text-primary">{cite.clientName}</span>
                          <span aria-hidden>·</span>
                          <span>{isEmail ? "Email" : cite.meetingType}</span>
                          <span aria-hidden>·</span>
                          <span>{formatMeetingDate(cite.meetingDate)}</span>
                          {!isEmail && cite.transcriptStartSec !== undefined ? (
                            <>
                              <span aria-hidden>·</span>
                              <span className="tabular-nums">
                                at {formatTimestamp(cite.transcriptStartSec)}
                              </span>
                            </>
                          ) : null}
                          {hash ? (
                            <span className="font-mono text-[11px]" title={cite.contentSha256}>
                              {hash}
                            </span>
                          ) : null}
                        </span>
                        {cite.snippet ? (
                          <span className="mt-1 line-clamp-2 block text-[12.5px] text-text-secondary">
                            &ldquo;{cite.snippet}&rdquo;
                          </span>
                        ) : null}
                      </span>
                      <ArrowUpRight
                        className="mt-0.5 h-4 w-4 shrink-0 text-text-secondary opacity-60 group-hover:opacity-100"
                        aria-hidden
                      />
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        )}

        {state.kind === "answer" && (
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-surface-border px-4 py-2.5 text-[12px] text-text-secondary">
            <span>
              Answered from {state.retrieval.candidatesUsed} source
              {state.retrieval.candidatesUsed === 1 ? "" : "s"}
              {state.retrieval.candidatesScanned > 0
                ? ` of ${state.retrieval.candidatesScanned} scanned`
                : ""}{" "}
              in this workspace
            </span>
            {state.latencyMs > 0 ? (
              <>
                <span aria-hidden>·</span>
                <span>Response time {formatLatency(state.latencyMs)}</span>
              </>
            ) : null}
            {state.retrieval.populationStatement ? (
              <p className="basis-full">{state.retrieval.populationStatement}</p>
            ) : null}
          </div>
        )}
      </div>
    </article>
  );
}
