import { describe, expect, it } from "vitest";
import { UsageSummary } from "./usage.js";

const summary = {
  day: "2026-11-27",
  month: "2026-11",
  resets_on: "2026-12-01",
  features: [
    { feature: "videos", today: 1, month: 12 },
    { feature: "ai_meaning", today: 3, month: 40 },
  ],
  transfer: {
    used_characters: 55000,
    limit_characters: 165000,
    minutes_left: 120,
  },
  ai_calls: { used: 3, limit: 200 },
  paid_features_paused: false,
};

describe("usage contract", () => {
  it("parses a user's summary", () => {
    expect(UsageSummary.parse(summary)).toEqual(summary);
  });

  it("rejects negative counts and a malformed day", () => {
    expect(
      UsageSummary.safeParse({ ...summary, ai_calls: { used: -1, limit: 200 } })
        .success,
    ).toBe(false);

    expect(
      UsageSummary.safeParse({ ...summary, day: "27.11.2026" }).success,
    ).toBe(false);
  });
});
