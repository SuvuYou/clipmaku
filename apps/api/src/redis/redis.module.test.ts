import { Test } from "@nestjs/testing";
import { redisUrl } from "./redis.config";
import { REDIS_CLIENT, RedisModule } from "./redis.module";

describe("redisUrl", () => {
  it("reads REDIS_URL", () => {
    expect(redisUrl({ REDIS_URL: "redis://cache:6380" })).toBe(
      "redis://cache:6380",
    );
  });

  it("falls back to the local Compose Redis", () => {
    expect(redisUrl({})).toBe("redis://localhost:6379");
  });
});

describe("RedisModule", () => {
  async function moduleWith(status: string) {
    const client = { status, quit: vi.fn(async () => "OK") };
    const moduleRef = await Test.createTestingModule({ imports: [RedisModule] })
      .overrideProvider(REDIS_CLIENT)
      .useValue(client)
      .compile();
    return { client, moduleRef };
  }

  it("closes the client it owns when the app shuts down", async () => {
    const { client, moduleRef } = await moduleWith("ready");
    await moduleRef.close();
    expect(client.quit).toHaveBeenCalledOnce();
  });

  it("leaves a client that never connected alone", async () => {
    const { client, moduleRef } = await moduleWith("wait");
    await moduleRef.close();
    expect(client.quit).not.toHaveBeenCalled();
  });
});
