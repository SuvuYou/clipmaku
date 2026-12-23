import * as Sentry from "@sentry/nextjs";
import { z } from "zod";
import { sentryOptions } from "@/lib/observability/sentry-options";

z.config({ jitless: true });

Sentry.init(sentryOptions(process.env.NEXT_PUBLIC_SENTRY_DSN));

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
