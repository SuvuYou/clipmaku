import * as Sentry from "@sentry/nestjs";
import { sentryOptions } from "./observability/sentry-options";

Sentry.init(sentryOptions());
