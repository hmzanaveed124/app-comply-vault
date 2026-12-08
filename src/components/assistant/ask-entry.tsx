"use client";

import { useEffect, useState } from "react";
import { Sparkles } from "lucide-react";
import { useAssistant } from "~/components/assistant/assistant-context";
import type { AssistantRecordContext } from "~/components/assistant/ask-request";
import { cn } from "~/lib/utils";

function useShortcutLabel(): string {
  const [label, setLabel] = useState("Ctrl K");
  useEffect(() => {
    if (/Mac|iPhone|iPad/.test(navigator.platform)) setLabel("⌘K");
  }, []);
  return label;
}

/** Global entry point: asks across the workspace and drops any record context. */
export function AskEntry({ className }: { className?: string }): React.JSX.Element {
  const { openAssistant } = useAssistant();
  const shortcut = useShortcutLabel();
  return (
    <button
      type="button"
      onClick={() => openAssistant({ context: null })}
      aria-keyshortcuts="Meta+K Control+K"
      aria-haspopup="dialog"
      className={cn(
        "cv-transition group flex h-9 w-full max-w-[440px] items-center gap-2 rounded-[10px] border border-surface-border bg-surface-card px-3 text-[13.5px] text-text-secondary",
        "hover:border-brand/35 hover:bg-briefing hover:text-text-primary",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      <Sparkles className="h-4 w-4 shrink-0 text-brand" aria-hidden />
      <span className="flex-1 truncate text-left">
        <span className="font-medium text-text-primary">Ask ComplyVault</span>
        <span className="hidden md:inline"> about meetings and client history</span>
      </span>
      <kbd className="hidden h-5 shrink-0 items-center rounded-[5px] border border-surface-border bg-surface-muted px-1.5 font-sans text-[11px] font-medium text-text-secondary sm:inline-flex">
        {shortcut}
      </kbd>
    </button>
  );
}

/** Page-specific entry point that carries an authorised record id to the Ask API. */
export function AskAboutRecordButton({
  context,
  label = "Ask about this meeting",
  className,
}: {
  context: AssistantRecordContext;
  label?: string;
  className?: string;
}): React.JSX.Element {
  const { openAssistant } = useAssistant();
  return (
    <button
      type="button"
      onClick={() => openAssistant({ context })}
      aria-haspopup="dialog"
      className={cn(
        "cv-transition inline-flex h-8 items-center gap-1.5 rounded-[8px] border border-surface-border bg-surface-card px-3 text-[13px] font-medium text-text-primary",
        "hover:border-brand/35 hover:bg-briefing focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
    >
      <Sparkles className="h-3.5 w-3.5 text-brand" aria-hidden />
      {label}
    </button>
  );
}
