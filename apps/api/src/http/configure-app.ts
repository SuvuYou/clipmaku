import type { NestExpressApplication } from "@nestjs/platform-express";
import { applyBodyLimits, type BodyLimit } from "./body-limits";

export function configureApp(
  app: NestExpressApplication,
  largerBodyLimits?: Record<string, BodyLimit>,
): void {
  app.disable("x-powered-by");
  app.set("trust proxy", "loopback");
  app.setGlobalPrefix("api");
  applyBodyLimits(app, largerBodyLimits);
}
