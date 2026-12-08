import { describe, expect, it } from "vitest";
import {
  buildAskBody,
  canSubmitQuestion,
  normaliseQuestion,
  toAskState,
} from "~/components/assistant/ask-request";

const citation = {
  meetingId: "m1",
  clientName: "Client A",
  meetingDate: "2026-03-04T00:00:00.000Z",
  meetingType: "Annual review",
  snippet: "fee schedule",
};

describe("question normalisation", () => {
  it("accepts questions without a trailing question mark and strips the legacy ask: prefix", () => {
    expect(normaliseQuestion("  ask: Summarise fees  ")).toBe("Summarise fees");
    expect(canSubmitQuestion("Summarise fees")).toBe(true);
  });

  it("rejects questions outside the API's 3–500 character bounds", () => {
    expect(canSubmitQuestion("hi")).toBe(false);
    expect(canSubmitQuestion("x".repeat(501))).toBe(false);
  });
});

describe("buildAskBody", () => {
  it("carries the meeting id only when a record context is set", () => {
    expect(buildAskBody("q?", null)).toEqual({ question: "q?" });
    expect(
      buildAskBody("q?", { kind: "meeting", meetingId: "cm1", label: "Client A" }),
    ).toEqual({ question: "q?", meetingId: "cm1" });
  });
});

describe("toAskState", () => {
  it("maps a cited answer and keeps retrieval coverage", () => {
    const state = toAskState(200, {
      success: true,
      data: {
        answer: "Yes.",
        citations: [citation],
        retrieval: { candidatesScanned: 9, candidatesUsed: 1, mode: "hybrid" },
        latencyMs: 900,
      },
    });
    expect(state).toMatchObject({
      kind: "answer",
      retrieval: { candidatesScanned: 9, candidatesUsed: 1 },
    });
  });

  it("never presents an uncited answer as an answer", () => {
    expect(toAskState(200, { success: true, data: { answer: "Probably.", citations: [] } }).kind).toBe(
      "no-evidence",
    );
  });

  it("maps honest misses, rate limits and failures without fabricating content", () => {
    expect(
      toAskState(200, {
        success: true,
        data: { kind: "honest-miss", answer: "Not in coverage", citations: [] },
      }).kind,
    ).toBe("honest-miss");
    expect(toAskState(429, { retryAfterSec: 12 })).toEqual({
      kind: "rate-limited",
      retryAfterSec: 12,
    });
    expect(toAskState(500, { success: false, message: "Provider unavailable" })).toEqual({
      kind: "error",
      message: "Provider unavailable",
    });
    expect(toAskState(200, "not json").kind).toBe("error");
  });
});
