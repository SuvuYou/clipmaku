import { Inject, Injectable } from "@nestjs/common";
import type { HealthCheck, HealthResponse } from "@linguastream/contracts";
import { db } from "@linguastream/db";
import type { Redis } from "ioredis";
import { REDIS_CLIENT } from "../redis/redis.module";

export const HEALTH_TIMEOUT_MS = 2_000;

async function probe(check: () => Promise<unknown>): Promise<HealthCheck> {
  let timer: NodeJS.Timeout | undefined;

  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("timeout")), HEALTH_TIMEOUT_MS);
  });

  try {
    await Promise.race([check(), timeout]);

    return "ok";
  } catch {
    return "down";
  } finally {
    clearTimeout(timer);
  }
}

@Injectable()
export class HealthService {
  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  async check(): Promise<HealthResponse> {
    const [postgres, redis] = await Promise.all([
      probe(() => db.$queryRaw`SELECT 1`),
      probe(() => this.redis.ping()),
    ]);

    return {
      status: postgres === "ok" && redis === "ok" ? "ok" : "down",
      checks: { postgres, redis },
    };
  }
}
