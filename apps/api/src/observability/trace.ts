import * as Sentry from "@sentry/nestjs";
import type { NextFunction, Request, Response } from "express";

export function currentTraceId(): string | undefined {
  if (!Sentry.isEnabled()) return undefined;

  return Sentry.getCurrentScope().getPropagationContext().traceId;
}

export function traceIdHeader(
  _req: Request,
  res: Response,
  next: NextFunction,
): void {
  const traceId = currentTraceId();
  if (traceId) res.setHeader("X-Trace-Id", traceId);

  next();
}
