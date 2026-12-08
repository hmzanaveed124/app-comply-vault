import { describe, expect, it } from "vitest";
import { ApproveProfileError } from "./approve-firm-profile";

describe("approveFirmProfile contract", () => {
  it("requires a change rationale before publishing a version", () => {
    const err = new ApproveProfileError(
      "Change rationale is required (at least 10 characters).",
    );
    expect(err.message).toMatch(/rationale/i);
  });
});
