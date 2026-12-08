"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  canSubmitQuestion,
  normaliseQuestion,
  requestAnswer,
  type AskState,
  type AssistantRecordContext,
} from "~/components/assistant/ask-request";

export type AssistantTurn = {
  id: string;
  question: string;
  context: AssistantRecordContext | null;
  state: AskState;
};

type OpenOptions = {
  /** Record to scope the next question to. `null` clears any current context. */
  context?: AssistantRecordContext | null;
  /** Prefills the composer without submitting. */
  draft?: string;
};

export type AssistantValue = {
  open: boolean;
  expanded: boolean;
  context: AssistantRecordContext | null;
  turns: AssistantTurn[];
  draft: string;
  pending: boolean;
  openAssistant: (options?: OpenOptions) => void;
  closeAssistant: () => void;
  toggleExpanded: () => void;
  setDraft: (value: string) => void;
  clearContext: () => void;
  ask: (question: string) => boolean;
  retry: (turnId: string) => void;
  clearConversation: () => void;
};

const AssistantContext = createContext<AssistantValue | null>(null);

let turnSeq = 0;
function nextTurnId(): string {
  turnSeq += 1;
  return `turn-${turnSeq}`;
}

export function AssistantProvider({
  scopeKey,
  children,
}: {
  /** Firm/session boundary — the conversation and context reset when it changes. */
  scopeKey: string;
  children: React.ReactNode;
}): React.JSX.Element {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [context, setContext] = useState<AssistantRecordContext | null>(null);
  const [turns, setTurns] = useState<AssistantTurn[]>([]);
  const [draft, setDraft] = useState("");
  const abortRef = useRef<AbortController | null>(null);
  const scopeRef = useRef(scopeKey);

  useEffect(() => {
    if (scopeRef.current === scopeKey) return;
    scopeRef.current = scopeKey;
    abortRef.current?.abort();
    abortRef.current = null;
    setTurns([]);
    setContext(null);
    setDraft("");
  }, [scopeKey]);

  useEffect(() => () => abortRef.current?.abort(), []);

  const run = useCallback(
    (turnId: string, question: string, ctx: AssistantRecordContext | null) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const scopeAtStart = scopeRef.current;
      void requestAnswer(question, ctx, controller.signal)
        .then((state) => {
          if (scopeRef.current !== scopeAtStart) return;
          setTurns((prev) => prev.map((t) => (t.id === turnId ? { ...t, state } : t)));
          if (state.kind === "error" || state.kind === "rate-limited") {
            setDraft((current) => (current.trim().length === 0 ? question : current));
          }
        })
        .catch(() => {
          // Aborted: a newer question or a firm switch superseded this request.
        });
    },
    [],
  );

  const ask = useCallback(
    (raw: string): boolean => {
      if (!canSubmitQuestion(raw)) return false;
      if (turns.some((t) => t.state.kind === "loading")) return false;
      const question = normaliseQuestion(raw);
      const id = nextTurnId();
      setTurns((prev) => [...prev, { id, question, context, state: { kind: "loading" } }]);
      setDraft("");
      run(id, question, context);
      return true;
    },
    [context, run, turns],
  );

  const retry = useCallback(
    (turnId: string) => {
      const turn = turns.find((t) => t.id === turnId);
      if (!turn || turns.some((t) => t.state.kind === "loading")) return;
      setTurns((prev) =>
        prev.map((t) => (t.id === turnId ? { ...t, state: { kind: "loading" } } : t)),
      );
      setDraft((current) => (current === turn.question ? "" : current));
      run(turnId, turn.question, turn.context);
    },
    [turns, run],
  );

  const openAssistant = useCallback((options?: OpenOptions) => {
    if (options && "context" in options) setContext(options.context ?? null);
    if (options?.draft !== undefined) setDraft(options.draft);
    setOpen(true);
  }, []);

  const closeAssistant = useCallback(() => setOpen(false), []);
  const toggleExpanded = useCallback(() => setExpanded((v) => !v), []);
  const clearContext = useCallback(() => setContext(null), []);
  const clearConversation = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setTurns([]);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent): void => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey) && !e.altKey) {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const value = useMemo<AssistantValue>(
    () => ({
      open,
      expanded,
      context,
      turns,
      draft,
      pending: turns.some((t) => t.state.kind === "loading"),
      openAssistant,
      closeAssistant,
      toggleExpanded,
      setDraft,
      clearContext,
      ask,
      retry,
      clearConversation,
    }),
    [
      open,
      expanded,
      context,
      turns,
      draft,
      openAssistant,
      closeAssistant,
      toggleExpanded,
      clearContext,
      ask,
      retry,
      clearConversation,
    ],
  );

  return <AssistantContext.Provider value={value}>{children}</AssistantContext.Provider>;
}

export function useAssistant(): AssistantValue {
  const value = useContext(AssistantContext);
  if (!value) throw new Error("useAssistant must be used within AssistantProvider");
  return value;
}

/** For record pages that render outside the app shell in tests or demos. */
export function useOptionalAssistant(): AssistantValue | null {
  return useContext(AssistantContext);
}
