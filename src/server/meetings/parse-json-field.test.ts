import { describe, expect, it } from "vitest";
import { parseStoredJson } from "./parse-json-field";

describe("parseStoredJson", () => {
  it("returns objects unchanged", () => {
    const obj = { segments: [{ text: "hi" }] };
    expect(parseStoredJson(obj)).toEqual(obj);
  });

  it("parses a JSON string into an object", () => {
    expect(
      parseStoredJson('{"topics":["fees"],"disclosures":[]}'),
    ).toEqual({ topics: ["fees"], disclosures: [] });
  });

  it("unwraps double-encoded JSON strings", () => {
    const inner = JSON.stringify({ segments: [], duration: 0 });
    const outer = JSON.stringify(inner);
    expect(parseStoredJson(outer)).toEqual({ segments: [], duration: 0 });
  });

  it("returns null for invalid JSON or non-objects", () => {
    expect(parseStoredJson("not-json")).toBeNull();
    expect(parseStoredJson("42")).toBeNull();
    expect(parseStoredJson(null)).toBeNull();
  });
});
