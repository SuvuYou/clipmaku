import type { NestExpressApplication } from "@nestjs/platform-express";
import { applyBodyLimits, type BodyLimit } from "./body-limits";
import { traceIdHeader } from "../observability/trace";

export function trustProxySetting(
  value = process.env.TRUST_PROXY,
): string | number {
  const setting = value?.trim() || "loopback";

  return /^\d+$/.test(setting) ? Number(setting) : setting;
}

export function configureApp(
  app: NestExpressApplication,
  largerBodyLimits?: Record<string, BodyLimit>,
): void {
  app.disable("x-powered-by");
  app.set("trust proxy", trustProxySetting());
  app.use(traceIdHeader);
  app.setGlobalPrefix("api");
  app.enableShutdownHooks();
  applyBodyLimits(app, largerBodyLimits);
}
