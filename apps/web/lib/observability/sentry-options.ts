import { scrubBreadcrumb, scrubEvent } from "@linguastream/contracts";

export function sentryOptions(dsn: string | undefined) {
  const value = dsn?.trim() || undefined;

  return {
    dsn: value,
    enabled: value !== undefined,
    environment:
      process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT ||
      process.env.NODE_ENV ||
      "development",
    sendDefaultPii: false,
    tracesSampleRate: 0,
    beforeSend: scrubEvent,
    beforeBreadcrumb: scrubBreadcrumb,
  };
}
