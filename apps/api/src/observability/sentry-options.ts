import { scrubBreadcrumb, scrubEvent } from "@linguastream/contracts";

export function sentryOptions(env: NodeJS.ProcessEnv = process.env) {
  const dsn = env.SENTRY_DSN?.trim() || undefined;

  return {
    dsn,
    enabled: dsn !== undefined,
    environment: env.SENTRY_ENVIRONMENT || env.NODE_ENV || "development",
    release: env.SENTRY_RELEASE || undefined,
    sendDefaultPii: false,
    beforeSend: scrubEvent,
    beforeBreadcrumb: scrubBreadcrumb,
  };
}
