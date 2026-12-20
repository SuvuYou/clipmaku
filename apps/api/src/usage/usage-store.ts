import { Inject, Injectable } from "@nestjs/common";
import type { Redis } from "ioredis";
import { REDIS_CLIENT } from "../redis/redis.module";

const ADD_WITHIN = `
local current = tonumber(redis.call("GET", KEYS[1]) or "0")
local amount = tonumber(ARGV[1])
if current + amount > tonumber(ARGV[2]) then return -1 end
local total = redis.call("INCRBY", KEYS[1], amount)
redis.call("EXPIRE", KEYS[1], ARGV[3])
return total
`;

@Injectable()
export class UsageStore {
  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  async get(key: string): Promise<number> {
    return Number((await this.redis.get(key)) ?? 0);
  }

  async getMany(keys: string[]): Promise<number[]> {
    if (keys.length === 0) return [];

    return (await this.redis.mget(...keys)).map((value) => Number(value ?? 0));
  }

  async addWithin(
    key: string,
    amount: number,
    limit: number,
    ttlSeconds: number,
  ): Promise<number | null> {
    const total = Number(
      await this.redis.eval(ADD_WITHIN, 1, key, amount, limit, ttlSeconds),
    );

    return total < 0 ? null : total;
  }

  async add(key: string, amount: number, ttlSeconds: number): Promise<number> {
    const total = await this.redis.incrby(key, amount);
    await this.redis.expire(key, ttlSeconds);

    return total;
  }

  async setOnce(key: string, ttlSeconds: number): Promise<boolean> {
    return (await this.redis.set(key, "1", "EX", ttlSeconds, "NX")) === "OK";
  }

  async deleteUserKeys(userId: string): Promise<number> {
    let removed = 0;
    let cursor = "0";
    do {
      const [next, keys] = await this.redis.scan(
        cursor,
        "MATCH",
        `usage:*:${userId}:*`,
        "COUNT",
        500,
      );
      cursor = next;
      if (keys.length > 0) removed += await this.redis.del(...keys);
    } while (cursor !== "0");

    return removed;
  }
}
