import { HttpException, HttpStatus, Injectable } from "@nestjs/common";
import {
  Throttle,
  ThrottlerGuard,
  type ThrottlerOptions,
} from "@nestjs/throttler";
import type { ApiError } from "@linguastream/contracts";
import type { AuthUser } from "../auth/auth-user";

export const DEFAULT_RATE_LIMIT = { limit: 300, ttl: 60_000 };
export const STRICT_RATE_LIMIT = { limit: 20, ttl: 60_000 };
export const IP_RATE_LIMIT = { limit: 600, ttl: 60_000 };

export const RATE_LIMITS: ThrottlerOptions[] = [
  { name: "default", ...DEFAULT_RATE_LIMIT },
  {
    name: "ip",
    ...IP_RATE_LIMIT,
    generateKey: (_context, tracker, name) => `${name}:${tracker}`,
  },
];

export const RateLimit = (
  limit = STRICT_RATE_LIMIT.limit,
  ttlMs = STRICT_RATE_LIMIT.ttl,
) => Throttle({ default: { limit, ttl: ttlMs } });

@Injectable()
export class RateLimitGuard extends ThrottlerGuard {
  protected readonly limitName: string = "default";

  async onModuleInit(): Promise<void> {
    await super.onModuleInit();
    this.throttlers = this.throttlers.filter(
      (throttler) => throttler.name === this.limitName,
    );
  }

  protected async getTracker(req: Record<string, unknown>): Promise<string> {
    const user = req.user as AuthUser | undefined;

    return user ? `user:${user.id}` : `ip:${String(req.ip)}`;
  }

  protected async throwThrottlingException(): Promise<void> {
    throw new HttpException(
      { error: "Too many requests" } satisfies ApiError,
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }
}

@Injectable()
export class IpRateLimitGuard extends RateLimitGuard {
  protected readonly limitName = "ip";

  protected async getTracker(req: Record<string, unknown>): Promise<string> {
    return `ip:${String(req.ip)}`;
  }
}
