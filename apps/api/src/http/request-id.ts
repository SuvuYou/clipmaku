import { randomUUID } from "node:crypto";
import * as Sentry from "@sentry/nestjs";
import type { NextFunction, Request, Response } from "express";

const VALID = /^[A-Za-z0-9-]{8,64}$/;

export function requestIdOf(req: Request): string | undefined {
  return (req as Request & { requestId?: string }).requestId;
}

export function requestId(req: Request, res: Response, next: NextFunction) {
  const incoming = req.header("x-request-id");
  const id = incoming && VALID.test(incoming) ? incoming : randomUUID();

  (req as Request & { requestId?: string }).requestId = id;

  res.setHeader("X-Request-Id", id);
  Sentry.getIsolationScope().setTag("request_id", id);

  next();
}
