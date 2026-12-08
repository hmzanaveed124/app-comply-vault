import { describe, expect, it } from "vitest";
import { buildRiactMeetingDialogue } from "./meeting-transcripts";

describe("buildRiactMeetingDialogue", () => {
  it("builds a multi-turn fee / distribution conversation (not a 2-line summary)", () => {
    const dialogue = buildRiactMeetingDialogue({
      clientName: "Marcus Holloway",
      meetingType: "Quarterly Check-in",
      topics: ["fee statement review", "distribution planning"],
    });

    expect(dialogue.transcript.segments.length).toBeGreaterThanOrEqual(10);
    expect(dialogue.transcript.duration).toBeGreaterThan(480);
    expect(
      dialogue.transcript.segments.some((s) => s.speaker === "Advisor"),
    ).toBe(true);
    expect(
      dialogue.transcript.segments.some((s) => s.speaker === "Client"),
    ).toBe(true);
    expect(
      dialogue.transcript.segments.some((s) => /fee/i.test(s.text)),
    ).toBe(true);
    expect(
      dialogue.transcript.segments.some((s) => /distribution/i.test(s.text)),
    ).toBe(true);
    expect(dialogue.disclosure.snippet.length).toBeGreaterThan(40);
    expect(dialogue.followUp.snippet.length).toBeGreaterThan(20);
  });

  it("does not emit the old stub summary wording", () => {
    const dialogue = buildRiactMeetingDialogue({
      clientName: "Marcus Holloway",
      meetingType: "Quarterly Check-in",
      topics: ["fee statement review", "distribution planning"],
    });
    const joined = dialogue.transcript.segments.map((s) => s.text).join(" ");
    expect(joined).not.toMatch(/Today we covered .+ with .+Advisory fee schedule/);
  });
});
