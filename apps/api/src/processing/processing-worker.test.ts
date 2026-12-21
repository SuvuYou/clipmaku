import { Logger } from "@nestjs/common";
import type { ProcessingRepository } from "./processing.repository";
import { PENDING_SWEEP_MS, ProcessingWorker } from "./processing-worker";
import {
  PROCESS_TRACK_JOB,
  TRANSLATE_TRACK_JOB,
  translateJobId,
} from "./queue-config";
import type { ReanalyseService } from "./reanalyse/reanalyse.service";
import type { TrackProcessor } from "./track-processor";

const added = vi.fn(async () => undefined);
const jobs = new Map<
  string,
  { isFailed: () => Promise<boolean>; remove: ReturnType<typeof vi.fn> }
>();

vi.mock("bullmq", () => ({
  Queue: class {
    add = added;
    getJob = vi.fn(async (id: string) => jobs.get(id));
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
    pendingTranslationTrackIds: vi.fn(async (): Promise<string[]> => []),
    newestReadyTracks: vi.fn(async (): Promise<string[]> => []),
  };
  const processor = { indexTrack: vi.fn(async () => undefined) };
  const worker = new ProcessingWorker(
    processor as unknown as TrackProcessor,
    repository as unknown as ProcessingRepository,
    { run: vi.fn(async () => []) } as unknown as Pick<ReanalyseService, "run">,
  );
  return { worker, repository, processor };
}

describe("ProcessingWorker pending sweep", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    added.mockClear();
    jobs.clear();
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

  it("removes a leftover failed job so a pending track is queued again", async () => {
    const order: string[] = [];
    const remove = vi.fn(async () => void order.push("remove"));
    jobs.set("track-1", { isFailed: async () => true, remove });
    added.mockImplementation(async () => void order.push("add"));
    const { worker } = setup(async () => ["track-1"]);

    await worker.onModuleInit();

    expect(order).toEqual(["remove", "add"]);
    added.mockImplementation(async () => undefined);
    await worker.onModuleDestroy();
  });

  it("leaves a job that is still waiting or running in place", async () => {
    const remove = vi.fn(async () => undefined);
    jobs.set("track-1", { isFailed: async () => false, remove });
    const { worker } = setup(async () => ["track-1"]);

    await worker.onModuleInit();

    expect(remove).not.toHaveBeenCalled();
    expect(added).toHaveBeenCalledOnce();
    await worker.onModuleDestroy();
  });

  it("does the same for a translation whose job failed", async () => {
    const remove = vi.fn(async () => undefined);
    jobs.set(translateJobId("track-2"), { isFailed: async () => true, remove });
    const { worker, repository } = setup(async () => []);
    repository.pendingTranslationTrackIds.mockResolvedValue(["track-2"]);

    await worker.onModuleInit();

    expect(remove).toHaveBeenCalledOnce();
    expect(added).toHaveBeenCalledWith(
      TRANSLATE_TRACK_JOB,
      { trackId: "track-2" },
      expect.objectContaining({ jobId: translateJobId("track-2") }),
    );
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

  it("stops the word data backfill between videos when the worker shuts down", async () => {
    const { worker, repository, processor } = setup(async () => []);
    repository.newestReadyTracks.mockResolvedValue(["t1", "t2", "t3"]);
    let finishFirst!: () => void;
    processor.indexTrack.mockImplementationOnce(
      () =>
        new Promise<undefined>(
          (resolve) => (finishFirst = () => resolve(undefined)),
        ),
    );
    await worker.onModuleInit();
    await vi.waitFor(() => expect(processor.indexTrack).toHaveBeenCalled());
    const stopped = worker.onModuleDestroy();
    finishFirst();
    await stopped;
    await worker.backfill;
    expect(processor.indexTrack).toHaveBeenCalledTimes(1);
  });
});
