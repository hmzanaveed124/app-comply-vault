import type {
  AnswerCardProps,
  AnswerCitation,
} from "~/components/global-search/AnswerCard";

export type AskState = AnswerCardProps["state"];

/**
 * Record context the Ask API can actually scope to. `/api/ask` accepts only a
 * `meetingId`, so other record types are not represented here.
 */
export type AssistantRecordContext = {
  kind: "meeting";
  meetingId: string;
  /** Visible label, e.g. "Annual review · Mar 4, 2026". */
  label: string;
  /** Where the context came from, shown as a qualifier ("Source of finding"). */
  origin?: string;
};

export const ASK_MIN_LENGTH = 3;
export const ASK_MAX_LENGTH = 500;

const ASK_PREFIX = /^ask:\s*/i;

/** Questions submit as typed — no trailing "?" required; a legacy `ask:` prefix is stripped. */
export function normaliseQuestion(raw: string): string {
  return raw.trim().replace(ASK_PREFIX, "").trim();
}

export function canSubmitQuestion(raw: string): boolean {
  const q = normaliseQuestion(raw);
  return q.length >= ASK_MIN_LENGTH && q.length <= ASK_MAX_LENGTH;
}

export function buildAskBody(
  question: string,
  context: AssistantRecordContext | null,
): { question: string; meetingId?: string } {
  return context?.kind === "meeting"
    ? { question, meetingId: context.meetingId }
    : { question };
}

type AskSuccessData = {
  answer: string;
  citations: AnswerCitation[];
  retrieval?: {
    candidatesScanned: number;
    candidatesUsed: number;
    mode: string;
    populationStatement?: string;
  };
  model?: string;
  latencyMs?: number;
  kind?: "answer" | "honest-miss";
  missReason?: string;
  missing?: string;
  elements?: Array<{ text: string; provenance: string }>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** Maps an `/api/ask` HTTP response to a displayable state. Never fabricates an answer. */
export function toAskState(status: number, body: unknown): AskState {
  const data = isRecord(body) ? body : {};
  if (status === 429) {
    const retryAfterSec =
      typeof data.retryAfterSec === "number" ? data.retryAfterSec : 30;
    return { kind: "rate-limited", retryAfterSec };
  }
  if (status < 200 || status >= 300 || data.success !== true || !isRecord(data.data)) {
    return {
      kind: "error",
      message: typeof data.message === "string" ? data.message : "Failed",
    };
  }
  const inner = data.data as AskSuccessData; // CAST: envelope validated as success above; fields defaulted below
  const citations = Array.isArray(inner.citations) ? inner.citations : [];

  if (inner.kind === "honest-miss") {
    return {
      kind: "honest-miss",
      answer: inner.answer,
      missReason: inner.missReason,
      missing: inner.missing,
      populationStatement: inner.retrieval?.populationStatement,
    };
  }
  if (citations.length === 0) {
    return { kind: "no-evidence", answer: inner.answer };
  }
  return {
    kind: "answer",
    answer: inner.answer,
    citations,
    retrieval: inner.retrieval ?? {
      candidatesScanned: 0,
      candidatesUsed: citations.length,
      mode: "keyword",
    },
    model: inner.model ?? "",
    latencyMs: inner.latencyMs ?? 0,
    elements: inner.elements,
  };
}

export async function requestAnswer(
  question: string,
  context: AssistantRecordContext | null,
  signal?: AbortSignal,
): Promise<AskState> {
  try {
    const response = await fetch("/api/ask", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(buildAskBody(question, context)),
      signal,
    });
    const body: unknown = await response.json().catch(() => ({}));
    return toAskState(response.status, body);
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") throw err;
    return { kind: "error", message: "Network error" };
  }
}
