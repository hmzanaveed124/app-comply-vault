import type { ExtractionData } from "~/server/extraction/types";
import { asEvidenceMapItems, createEvidenceMap } from "~/server/extraction/evidence";
import type { TranscriptSegment } from "~/server/transcription/types";
import { parseStoredJson } from "~/server/meetings/parse-json-field";

export type NormalizedTranscript = {
  segments: TranscriptSegment[];
  duration?: number;
};

/**
 * Coerce Meeting.extraction (object or double-encoded string) into a complete
 * ExtractionData shape safe for PDF/CSV mutation and export.
 */
export function normalizeExtractionForExport(raw: unknown): ExtractionData | null {
  const parsed = parseStoredJson<Partial<ExtractionData>>(raw);
  if (!parsed) return null;

  return {
    topics: Array.isArray(parsed.topics) ? parsed.topics : [],
    advisorName: parsed.advisorName,
    recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : [],
    disclosures: Array.isArray(parsed.disclosures) ? parsed.disclosures : [],
    decisions: Array.isArray(parsed.decisions) ? parsed.decisions : [],
    followUps: Array.isArray(parsed.followUps) ? parsed.followUps : [],
    evidenceMap: asEvidenceMapItems(parsed.evidenceMap),
    extractedAt:
      typeof parsed.extractedAt === "string" ? parsed.extractedAt : new Date(0).toISOString(),
    provider: typeof parsed.provider === "string" ? parsed.provider : "unknown",
    processingTime:
      typeof parsed.processingTime === "number" ? parsed.processingTime : 0,
  };
}

/**
 * Coerce Meeting.transcript into `{ segments }` for export / UI.
 */
export function normalizeTranscriptForExport(raw: unknown): NormalizedTranscript | null {
  const parsed = parseStoredJson<NormalizedTranscript>(raw);
  if (!parsed || !Array.isArray(parsed.segments) || parsed.segments.length === 0) {
    return null;
  }
  return {
    segments: parsed.segments.map((seg) => ({
      startTime: Number(seg.startTime) || 0,
      endTime: Number(seg.endTime) || 0,
      speaker: typeof seg.speaker === "string" ? seg.speaker : "Unknown",
      text: typeof seg.text === "string" ? seg.text : "",
    })),
    duration: typeof parsed.duration === "number" ? parsed.duration : undefined,
  };
}

/**
 * Fill evidenceMap from extraction claims + transcript when seed data omitted it.
 */
export function ensureEvidenceMap(
  extraction: ExtractionData,
  transcript: NormalizedTranscript,
): ExtractionData {
  if (extraction.evidenceMap.length > 0) return extraction;
  return {
    ...extraction,
    evidenceMap: createEvidenceMap(
      {
        topics: extraction.topics,
        advisorName: extraction.advisorName,
        recommendations: extraction.recommendations,
        disclosures: extraction.disclosures,
        decisions: extraction.decisions,
        followUps: extraction.followUps,
        provider: extraction.provider,
        processingTime: extraction.processingTime,
      },
      { segments: transcript.segments, duration: transcript.duration ?? 0 },
    ),
  };
}
