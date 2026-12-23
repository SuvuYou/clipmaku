import { describe, expect, it } from "vitest";
import { HealthResponse } from "./health.js";

describe("HealthResponse", () => {
  it("accepts a status with the check of each dependency", () => {
    const body = {
      status: "down",
      checks: { postgres: "ok", redis: "down" },
    } as const;
    expect(HealthResponse.parse(body)).toEqual(body);
  });

  it("rejects any other status or a missing check", () => {
    expect(
      HealthResponse.safeParse({
        status: "degraded",
        checks: { postgres: "ok", redis: "ok" },
      }).success,
    ).toBe(false);
    expect(
      HealthResponse.safeParse({ status: "ok", checks: { postgres: "ok" } })
        .success,
    ).toBe(false);
  });
});
