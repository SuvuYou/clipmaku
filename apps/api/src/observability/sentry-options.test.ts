import { scrubEvent } from "@linguastream/contracts";
import { sentryOptions } from "./sentry-options";

describe("sentryOptions", () => {
  it("stays off without a DSN", () => {
    expect(sentryOptions({})).toMatchObject({
      dsn: undefined,
      enabled: false,
    });
    expect(sentryOptions({ SENTRY_DSN: " " }).enabled).toBe(false);
  });

  it("sends nothing personal and no spans, through the shared scrubber", () => {
    const options = sentryOptions({
      SENTRY_DSN: "https://key@o1.ingest.de.sentry.io/1",
      NODE_ENV: "production",
      SENTRY_RELEASE: "abc123",
    });
    expect(options).toMatchObject({
      enabled: true,
      environment: "production",
      release: "abc123",
      sendDefaultPii: false,
    });
    expect(options).not.toHaveProperty("tracesSampleRate");
    expect(options.beforeSend).toBe(scrubEvent);
  });
});
