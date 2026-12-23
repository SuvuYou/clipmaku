import { describe, expect, it, vi } from "vitest";
import { z } from "zod";

vi.mock("@sentry/nextjs", () => ({
  init: vi.fn(),
  captureRouterTransitionStart: vi.fn(),
}));

describe("instrumentation-client", () => {
  it("turns off Zod's eval-based parsers so the CSP is never probed", async () => {
    await import("./instrumentation-client");

    expect(z.config().jitless).toBe(true);
  });
});
