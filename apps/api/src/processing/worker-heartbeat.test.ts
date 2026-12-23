import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  HEARTBEAT_MS,
  WorkerHeartbeat,
  heartbeatFile,
} from "./worker-heartbeat";

describe("WorkerHeartbeat", () => {
  let dir: string;

  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), "heartbeat-"));
  });

  afterEach(async () => {
    vi.useRealTimers();
    await rm(dir, { recursive: true, force: true });
  });

  it("writes the file at start and again on every beat until shutdown", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "Date"] });
    vi.setSystemTime(1_000);
    const file = path.join(dir, "beat");
    const heartbeat = new WorkerHeartbeat(file);

    await heartbeat.onModuleInit();
    expect(await readFile(file, "utf8")).toBe("1000");

    vi.setSystemTime(2_000);
    await vi.advanceTimersByTimeAsync(HEARTBEAT_MS);
    await vi.waitFor(async () =>
      expect(await readFile(file, "utf8")).toBe(String(2_000 + HEARTBEAT_MS)),
    );

    heartbeat.onModuleDestroy();
    const before = (await stat(file)).mtimeMs;
    await vi.advanceTimersByTimeAsync(HEARTBEAT_MS * 3);
    expect((await stat(file)).mtimeMs).toBe(before);
  });

  it("uses WORKER_HEARTBEAT_FILE when set", () => {
    expect(heartbeatFile({ WORKER_HEARTBEAT_FILE: "/run/beat" })).toBe(
      "/run/beat",
    );
    expect(heartbeatFile({})).toBe("/tmp/worker-heartbeat");
  });
});
