import { Logger } from "@nestjs/common";
import type { ProcessingRepository } from "./processing.repository";
import { PENDING_SWEEP_MS, ProcessingWorker } from "./processing-worker";
import { PROCESS_TRACK_JOB } from "./queue-config";
import type { ReanalyseService } from "./reanalyse/reanalyse.service";
import type { TrackProcessor } from "./track-processor";

const added = vi.fn(async () => undefined);

vi.mock("bullmq", () => ({
  Queue: class {
    add = added;
    close = vi.fn(async () => undefined);
  },
  Worker: class {
    on = vi.fn();
    close = vi.fn(async () => undefined);
  },
}));

function setup(pending: () => Promise<string[]>) {
  const repository = {
    pendingTrackIds: vi.fn(pending),
    pendingTranslationTrackIds: vi.fn(async () => []),
    newestReadyTracks: vi.fn(async () => []),
  };
  const worker = new ProcessingWorker(
    {} as TrackProcessor,
    repository as unknown as ProcessingRepository,
    { run: vi.fn(async () => []) } as unknown as Pick<ReanalyseService, "run">,
  );
  return { worker, repository };
}

describe("ProcessingWorker pending sweep", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    added.mockClear();
    vi.spyOn(Logger.prototype, "log").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("queues tracks that became pending after startup on the next sweep", async () => {
    let pending: string[] = [];
    const { worker } = setup(async () => pending);
    await worker.onModuleInit();
    expect(added).not.toHaveBeenCalled();

    pending = ["track-1"];
    await vi.advanceTimersByTimeAsync(PENDING_SWEEP_MS);

    expect(added).toHaveBeenCalledWith(
      PROCESS_TRACK_JOB,
      { trackId: "track-1" },
      expect.objectContaining({ jobId: "track-1" }),
    );
    await worker.onModuleDestroy();
  });

  it("logs a failed sweep and tries again on the next one", async () => {
    const warn = vi
      .spyOn(Logger.prototype, "warn")
      .mockImplementation(() => {});
    let calls = 0;
    const { worker } = setup(async () => {
      calls++;
      if (calls === 2) throw new Error("db down");
      return ["track-1"];
    });
    await worker.onModuleInit();
    added.mockClear();

    await vi.advanceTimersByTimeAsync(PENDING_SWEEP_MS);
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining("Pending sweep failed"),
    );
    expect(added).not.toHaveBeenCalled();

    await vi.advanceTimersByTimeAsync(PENDING_SWEEP_MS);
    expect(added).toHaveBeenCalledOnce();
    await worker.onModuleDestroy();
  });

  it("does not start a sweep while the previous one is still running", async () => {
    let release = () => {};
    let calls = 0;
    const { worker } = setup(async () => {
      calls++;
      if (calls === 2) await new Promise<void>((r) => (release = r));
      return [];
    });
    await worker.onModuleInit();

    await vi.advanceTimersByTimeAsync(PENDING_SWEEP_MS * 3);
    expect(calls).toBe(2);

    release();
    await vi.advanceTimersByTimeAsync(PENDING_SWEEP_MS);
    expect(calls).toBe(3);
    await worker.onModuleDestroy();
  });

  it("stops sweeping when the worker shuts down", async () => {
    const { worker, repository } = setup(async () => []);
    await worker.onModuleInit();
    await worker.onModuleDestroy();
    repository.pendingTrackIds.mockClear();

    await vi.advanceTimersByTimeAsync(PENDING_SWEEP_MS * 2);
    expect(repository.pendingTrackIds).not.toHaveBeenCalled();
  });
});
