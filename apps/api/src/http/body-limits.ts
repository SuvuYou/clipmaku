import type { NestExpressApplication } from "@nestjs/platform-express";
import {
  MAX_TRACK_CHARS,
  MAX_TRANSCRIPT_CHARS,
  addTranscriptRoute,
  createCaptureRoute,
} from "@linguastream/contracts";
import { json } from "express";

export type BodyLimit = string | number;

export const DEFAULT_BODY_LIMIT = "100kb";

const BYTES_PER_CHAR = 2;
const ENVELOPE_BYTES = 64 * 1024;

const forText = (maxChars: number) =>
  maxChars * BYTES_PER_CHAR + ENVELOPE_BYTES;

export const LARGER_BODY_LIMITS: Record<string, BodyLimit> = {
  [createCaptureRoute.path]: forText(MAX_TRACK_CHARS),
  [addTranscriptRoute.path]: forText(MAX_TRANSCRIPT_CHARS),
};

export function applyBodyLimits(
  app: NestExpressApplication,
  larger: Record<string, BodyLimit> = LARGER_BODY_LIMITS,
): void {
  for (const [path, limit] of Object.entries(larger)) {
    app.use(path, json({ limit }));
  }

  app.use(json({ limit: DEFAULT_BODY_LIMIT }));
}
