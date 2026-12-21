import { scrubEvent } from "@linguastream/contracts";
import { describe, expect, it } from "vitest";
import { sentryOptions } from "./sentry-options";

describe("sentryOptions", () => {
  it("stays off without a DSN", () => {
    expect(sentryOptions(undefined).enabled).toBe(false);
    expect(sentryOptions("  ").enabled).toBe(false);
  });

  it("scrubs events, sends nothing personal and no spans", () => {
    const options = sentryOptions("https://key@o1.ingest.de.sentry.io/1");
    expect(options).toMatchObject({
      enabled: true,
      sendDefaultPii: false,
    });
    expect(options).not.toHaveProperty("tracesSampleRate");
    expect(options.beforeSend).toBe(scrubEvent);
  });
});
