import { describe, expect, it } from "vitest";
import { playbookContextSchema } from "./update-playbook-context";
import { playbookScheduleSchema } from "./update-playbook-schedule";

describe("playbook input schemas", () => {
  it("accepts firm context updates without inventing verification", () => {
    const parsed = playbookContextSchema.safeParse({
      businessActivities: "Fee-only advisory for retail HNW clients",
      registrationJurisdiction: "SEC-registered",
      contextStatus: "DRAFT",
      markVerified: false,
    });
    expect(parsed.success).toBe(true);
  });

  it("persists schedule preferences without claiming a live cron", () => {
    const parsed = playbookScheduleSchema.safeParse({
      cadence: "WEEKDAYS",
      timezone: "America/Chicago",
      preferScheduledReview: true,
      sampling: { randomPercentage: 5 },
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.timezone).toBe("America/Chicago");
    }
  });

  it("rejects empty schedule timezone", () => {
    expect(
      playbookScheduleSchema.safeParse({
        cadence: "DAILY",
        timezone: "",
      }).success,
    ).toBe(false);
  });
});
