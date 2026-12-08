import { describe, expect, it } from "vitest";
import {
  ensureEvidenceMap,
  normalizeExtractionForExport,
  normalizeTranscriptForExport,
} from "./normalize-export-inputs";

describe("normalizeExtractionForExport", () => {
  it("parses double-encoded extraction and fills missing arrays", () => {
    const raw = JSON.stringify({
      topics: ["fee statement review", "distribution planning"],
      disclosures: [{ text: "Advisory fee schedule reviewed", startTime: 12 }],
      followUps: [{ text: "Email follow-up summary", startTime: 49 }],
    });
    const extraction = normalizeExtractionForExport(raw);
    expect(extraction).not.toBeNull();
    expect(extraction!.topics).toEqual([
      "fee statement review",
      "distribution planning",
    ]);
    expect(extraction!.evidenceMap).toEqual([]);
    expect(extraction!.recommendations).toEqual([]);
    // Must be a mutable object (not a string) so callers can assign fields.
    extraction!.evidenceMap = [{ field: "disclosure", claim: "x", startTime: 0, endTime: 1, snippet: "x", confidence: 1, edited: false }];
    expect(extraction!.evidenceMap).toHaveLength(1);
  });
});

describe("normalizeTranscriptForExport", () => {
  it("parses a string transcript into segments", () => {
    const raw = JSON.stringify({
      segments: [
        { startTime: 12, endTime: 48, speaker: "Advisor", text: "Hello" },
      ],
      duration: 78,
    });
    const transcript = normalizeTranscriptForExport(raw);
    expect(transcript?.segments).toHaveLength(1);
    expect(transcript?.segments[0]?.text).toBe("Hello");
  });

  it("returns null when segments are missing", () => {
    expect(normalizeTranscriptForExport("{}")).toBeNull();
    expect(normalizeTranscriptForExport(null)).toBeNull();
  });
});

describe("ensureEvidenceMap", () => {
  it("builds evidenceMap from disclosures/followUps when empty", () => {
    const extraction = normalizeExtractionForExport({
      topics: ["fees"],
      disclosures: [
        { text: "Fee schedule", startTime: 12, endTime: 48, snippet: "Fee schedule reviewed" },
      ],
      followUps: [
        { text: "Email summary", startTime: 49, endTime: 78, snippet: "Please email" },
      ],
      recommendations: [],
      decisions: [],
      evidenceMap: [],
    })!;
    const transcript = normalizeTranscriptForExport({
      segments: [
        { startTime: 12, endTime: 48, speaker: "Advisor", text: "Fee schedule reviewed" },
        { startTime: 49, endTime: 78, speaker: "Client", text: "Please email" },
      ],
      duration: 78,
    })!;
    const withMap = ensureEvidenceMap(extraction, transcript);
    expect(withMap.evidenceMap.length).toBeGreaterThan(0);
    expect(withMap.evidenceMap.some((e) => e.field === "disclosure")).toBe(true);
  });
});
