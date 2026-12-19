import type { Redis } from "ioredis";
import { HEALTH_TIMEOUT_MS, HealthService } from "./health.service";

const queryRaw = vi.hoisted(() => vi.fn());
vi.mock("@linguastream/db", () => ({ db: { $queryRaw: queryRaw } }));

const service = (ping: () => Promise<string>) =>
  new HealthService({ ping } as unknown as Redis);

describe("HealthService", () => {
  afterEach(() => {
    vi.useRealTimers();
    queryRaw.mockReset();
  });

  it("reports ok when Postgres and Redis answer", async () => {
    queryRaw.mockResolvedValue([{ "?column?": 1 }]);
    await expect(service(async () => "PONG").check()).resolves.toEqual({
      status: "ok",
      checks: { postgres: "ok", redis: "ok" },
    });
  });

  it("reports which one is down when a check fails", async () => {
    queryRaw.mockRejectedValue(new Error("connection refused"));
    await expect(service(async () => "PONG").check()).resolves.toEqual({
      status: "down",
      checks: { postgres: "down", redis: "ok" },
    });
  });

  it("counts a check that hangs as down after the timeout", async () => {
    vi.useFakeTimers();
    queryRaw.mockResolvedValue([]);
    const result = service(() => new Promise<string>(() => {})).check();
    await vi.advanceTimersByTimeAsync(HEALTH_TIMEOUT_MS);
    await expect(result).resolves.toMatchObject({
      status: "down",
      checks: { redis: "down" },
    });
  });
});
