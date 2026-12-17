import type { ConnectionOptions, JobsOptions } from "bullmq";
import { redisUrl } from "../redis/redis.config";

export const PROCESSING_QUEUE = "processing";
export const PROCESS_TRACK_JOB = "process-track";
export const TRANSLATE_TRACK_JOB = "translate-track";

export const translateJobId = (trackId: string) => `translate-${trackId}`;

export interface ProcessTrackJob {
  trackId: string;
}

export const PROCESS_TRACK_OPTIONS = {
  attempts: 3,
  backoff: { type: "exponential", delay: 10_000 },
  removeOnComplete: true,
  removeOnFail: { age: 7 * 24 * 60 * 60 },
} satisfies JobsOptions;

export function producerConnection(): ConnectionOptions {
  return { url: redisUrl(), enableOfflineQueue: false };
}

export function blockingConnection(): ConnectionOptions {
  return { url: redisUrl(), maxRetriesPerRequest: null };
}
