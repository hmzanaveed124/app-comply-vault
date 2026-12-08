"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Drawer } from "antd";
import {
  ArrowUp,
  Maximize2,
  Minimize2,
  RotateCcw,
  Sparkles,
  Video,
  X,
} from "lucide-react";
import { AnswerCard, type AnswerCitation } from "~/components/global-search/AnswerCard";
import {
  ASK_MAX_LENGTH,
  canSubmitQuestion,
} from "~/components/assistant/ask-request";
import { useAssistant, type AssistantTurn } from "~/components/assistant/assistant-context";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "~/components/ui/tooltip";
import { isEmailIntelligenceEnabled, isRelease1DemoEnabled } from "~/lib/feature-flags";
import {
  RIACT_CITATION_QUESTION,
  RIACT_SMS_REFUSAL_QUESTION,
} from "~/server/demo/riact/tenant";
import { cn } from "~/lib/utils";

type KeywordResult = {
  id: string;
  clientName: string;
  meetingDate: string;
  type: string;
  snippet?: string;
};

/** Prompts the meeting-transcript retrieval can actually answer. */
function suggestedPrompts(hasMeetingContext: boolean): string[] {
  if (hasMeetingContext) {
    return [
      "Summarise what was discussed in this meeting",
      "Were fees or costs discussed in this meeting?",
      "Find the passage where risk tolerance was discussed",
    ];
  }
  if (isRelease1DemoEnabled()) {
    return [RIACT_SMS_REFUSAL_QUESTION, RIACT_CITATION_QUESTION];
  }
  const prompts = [
    "Which meetings discussed fee changes?",
    "Were performance guarantees mentioned in any meeting",
  ];
  if (isEmailIntelligenceEnabled()) {
    prompts.push("Show emails where a client mentioned fees");
  }
  return prompts;
}

function composerPlaceholder(hasMeetingContext: boolean): string {
  if (hasMeetingContext) return "Ask about this meeting…";
  return isEmailIntelligenceEnabled()
    ? "Ask about your meetings, emails, or client history…"
    : "Ask about your meetings or client history…";
}

function KeywordMatches({
  question,
  onOpen,
}: {
  question: string;
  onOpen: (meetingId: string) => void;
}): React.JSX.Element | null {
  const [results, setResults] = useState<KeywordResult[] | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/search?q=${encodeURIComponent(question)}`, {
      credentials: "include",
      signal: controller.signal,
    })
      .then((res) => (res.ok ? res.json() : { results: [] }))
      .then((data: { results?: KeywordResult[] }) => setResults(data.results ?? []))
      .catch(() => setResults([]));
    return () => controller.abort();
  }, [question]);

  if (!results || results.length === 0) return null;
  return (
    <div className="ml-1 space-y-1">
      <p className="text-[12px] font-medium text-text-secondary">
        Keyword matches in meeting records (not an answer)
      </p>
      <ul className="space-y-1">
        {results.slice(0, 5).map((r) => (
          <li key={r.id}>
            <button
              type="button"
              onClick={() => onOpen(r.id)}
              className="cv-transition flex w-full items-center gap-2 rounded-[8px] px-2 py-1.5 text-left text-[13px] hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <Video className="h-3.5 w-3.5 shrink-0 text-text-secondary" aria-hidden />
              <span className="truncate font-medium text-text-primary">{r.clientName}</span>
              <span className="shrink-0 text-[12px] text-text-secondary">
                {r.type} · {new Date(r.meetingDate).toLocaleDateString()}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TurnView({
  turn,
  onOpenMeeting,
  onOpenCitation,
  onRetry,
}: {
  turn: AssistantTurn;
  onOpenMeeting: (id: string) => void;
  onOpenCitation: (cite: AnswerCitation) => void;
  onRetry: () => void;
}): React.JSX.Element {
  const fallback =
    turn.state.kind === "error" ||
    turn.state.kind === "no-evidence" ||
    turn.state.kind === "honest-miss";
  return (
    <div className="space-y-2">
      <AnswerCard
        question={turn.question}
        state={turn.state}
        contextLabel={turn.context?.label}
        onOpenMeeting={onOpenMeeting}
        onOpenCitation={onOpenCitation}
        onRetry={
          turn.state.kind === "error" || turn.state.kind === "rate-limited" ? onRetry : undefined
        }
      />
      {fallback && !turn.context ? (
        <KeywordMatches question={turn.question} onOpen={onOpenMeeting} />
      ) : null}
    </div>
  );
}

function IconAction({
  label,
  onClick,
  children,
  disabled,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  disabled?: boolean;
}): React.JSX.Element {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          onClick={onClick}
          aria-label={label}
          disabled={disabled}
          className="cv-transition flex h-8 w-8 items-center justify-center rounded-[8px] text-text-secondary hover:bg-surface-muted hover:text-text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-40"
        >
          {children}
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  );
}

export function AssistantPanel(): React.JSX.Element {
  const router = useRouter();
  const {
    open,
    expanded,
    context,
    turns,
    draft,
    pending,
    closeAssistant,
    toggleExpanded,
    setDraft,
    clearContext,
    ask,
    retry,
    clearConversation,
  } = useAssistant();
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    endRef.current?.scrollIntoView({ block: "end" });
  }, [open, turns]);

  useEffect(() => {
    const el = inputRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [draft, open]);

  const submit = (): void => {
    if (ask(draft)) inputRef.current?.focus();
  };

  const openMeeting = (meetingId: string): void => {
    closeAssistant();
    router.push(`/meetings/${meetingId}`);
  };

  const openCitation = (cite: AnswerCitation): void => {
    closeAssistant();
    if (cite.sourceType === "EMAIL") {
      router.push(`/communications/threads/${cite.threadId ?? cite.meetingId}`);
      return;
    }
    router.push(`/meetings/${cite.meetingId}`);
  };

  const prompts = suggestedPrompts(context?.kind === "meeting");
  const canSend = canSubmitQuestion(draft) && !pending;

  return (
    <Drawer
      open={open}
      onClose={closeAssistant}
      placement="right"
      size={expanded ? "min(1040px, 100vw)" : "min(540px, 100vw)"}
      closable={false}
      focusable={{ trap: true, focusTriggerAfterClose: true }}
      afterOpenChange={(visible) => {
        if (visible) inputRef.current?.focus();
      }}
      aria-labelledby="assistant-title"
      title={null}
      styles={{
        body: { padding: 0, display: "flex", flexDirection: "column" },
        header: { display: "none" },
        mask: { background: "rgba(24, 35, 33, 0.18)" },
      }}
      classNames={{ section: "bg-surface-page" }}
    >
      <div className="flex h-full min-h-0 flex-col">
        <header className="flex shrink-0 items-center gap-2 border-b border-surface-border bg-surface-card px-4 py-3">
          <span
            className="flex h-8 w-8 items-center justify-center rounded-[9px] bg-briefing text-brand"
            aria-hidden
          >
            <Sparkles className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="assistant-title" className="text-[15px] font-semibold text-text-primary">
              Ask ComplyVault
            </h2>
            <p className="truncate text-[12px] text-text-secondary">
              Answers cite records in this workspace
            </p>
          </div>
          <IconAction
            label="New conversation"
            onClick={clearConversation}
            disabled={turns.length === 0}
          >
            <RotateCcw className="h-4 w-4" />
          </IconAction>
          <span className="hidden sm:inline-flex">
            <IconAction
              label={expanded ? "Return to side panel" : "Expand to workspace"}
              onClick={toggleExpanded}
            >
              {expanded ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </IconAction>
          </span>
          <IconAction label="Close" onClick={closeAssistant}>
            <X className="h-4 w-4" />
          </IconAction>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className={cn("mx-auto space-y-5 px-4 py-5", expanded && "max-w-3xl")}>
            {turns.length === 0 ? (
              <div className="space-y-4">
                <div className="rounded-[14px] border border-surface-border bg-gradient-to-b from-briefing to-surface-card p-4">
                  <p className="text-[15px] font-semibold text-text-primary">
                    {context ? "Ask about this record" : "Ask across your workspace"}
                  </p>
                  <p className="mt-1 text-[13px] leading-relaxed text-text-secondary">
                    Answers are drafted from processed meeting transcripts
                    {isEmailIntelligenceEnabled() ? " and connected email" : ""} in this
                    workspace, with sources you can open. Unprocessed or unconnected sources
                    are not searched.
                  </p>
                </div>
                <div>
                  <p className="mb-2 text-[12px] font-medium text-text-secondary">Try asking</p>
                  <ul className="space-y-1.5">
                    {prompts.map((prompt) => (
                      <li key={prompt}>
                        <button
                          type="button"
                          onClick={() => ask(prompt)}
                          disabled={pending}
                          className="cv-transition w-full rounded-[10px] border border-surface-border bg-surface-card px-3.5 py-2.5 text-left text-[13.5px] text-text-primary hover:border-brand/40 hover:bg-selected focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {prompt}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <>
                <p className="text-center text-[12px] text-text-secondary">
                  Each question is answered independently from workspace records; earlier
                  answers are not used as context.
                </p>
                {turns.map((turn) => (
                  <TurnView
                    key={turn.id}
                    turn={turn}
                    onOpenMeeting={openMeeting}
                    onOpenCitation={openCitation}
                    onRetry={() => retry(turn.id)}
                  />
                ))}
              </>
            )}
            <div ref={endRef} />
          </div>
        </div>

        <form
          className="shrink-0 border-t border-surface-border bg-surface-card px-4 pb-3 pt-3"
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <div className={cn("mx-auto space-y-2", expanded && "max-w-3xl")}>
            {context ? (
              <div className="flex items-center gap-2 rounded-[8px] bg-selected px-2.5 py-1.5 text-[12.5px] text-selected-text">
                <Video className="h-3.5 w-3.5 shrink-0" aria-hidden />
                <span className="min-w-0 flex-1 truncate">
                  <span className="font-semibold">Context:</span>{" "}
                  {context.origin ? `${context.origin} · ` : ""}
                  {context.label}
                </span>
                <button
                  type="button"
                  onClick={clearContext}
                  className="cv-transition rounded-[6px] p-0.5 hover:bg-surface-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label="Remove record context and ask across the workspace"
                >
                  <X className="h-3.5 w-3.5" aria-hidden />
                </button>
              </div>
            ) : (
              <p className="text-[12px] text-text-secondary">Scope: all records in this workspace</p>
            )}
            <div className="cv-transition flex items-end gap-2 rounded-[12px] border border-surface-border bg-surface-card px-3 py-2 focus-within:border-brand/50 focus-within:ring-2 focus-within:ring-ring/30">
              <label htmlFor="assistant-composer" className="sr-only">
                Question
              </label>
              <textarea
                id="assistant-composer"
                ref={inputRef}
                rows={1}
                value={draft}
                maxLength={ASK_MAX_LENGTH}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    submit();
                  }
                }}
                placeholder={composerPlaceholder(context?.kind === "meeting")}
                className="max-h-40 min-h-[24px] flex-1 resize-none bg-transparent py-1 text-[14px] leading-6 text-text-primary outline-none placeholder:text-text-secondary"
              />
              <button
                type="submit"
                disabled={!canSend}
                aria-label="Send question"
                className="cv-transition flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-brand text-white hover:bg-brand-mid focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:bg-surface-muted disabled:text-text-secondary"
              >
                <ArrowUp className="h-4 w-4" aria-hidden />
              </button>
            </div>
            <p className="text-[11.5px] text-text-secondary">
              Enter to send · Shift+Enter for a new line · AI answers can be incomplete; open
              the sources before relying on them.
            </p>
          </div>
        </form>
      </div>
    </Drawer>
  );
}
