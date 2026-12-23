import { Logger } from "@nestjs/common";
import {
  SIGN_IN_SWEEP_MS,
  SignInDeletionSweep,
} from "./sign-in-deletion-sweep";
import type { SignInDeletions } from "./sign-in-deletions";

describe("SignInDeletionSweep", () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("retries pending sign-in deletions at start and every minute until shutdown", async () => {
    vi.useFakeTimers();
    vi.spyOn(Logger.prototype, "log").mockImplementation(() => undefined);
    const signIns = { retryDue: vi.fn(async () => 0) };
    const sweep = new SignInDeletionSweep(
      signIns as unknown as SignInDeletions,
    );

    sweep.onModuleInit();
    await vi.advanceTimersByTimeAsync(SIGN_IN_SWEEP_MS * 2);
    expect(signIns.retryDue).toHaveBeenCalledTimes(3);

    sweep.onModuleDestroy();
    await vi.advanceTimersByTimeAsync(SIGN_IN_SWEEP_MS * 3);
    expect(signIns.retryDue).toHaveBeenCalledTimes(3);
  });

  it("never runs two sweeps at once and survives a failed one", async () => {
    vi.spyOn(Logger.prototype, "warn").mockImplementation(() => undefined);
    let finish!: () => void;
    const signIns = {
      retryDue: vi
        .fn<() => Promise<number>>()
        .mockImplementationOnce(
          () => new Promise((resolve) => (finish = () => resolve(0))),
        )
        .mockRejectedValueOnce(new Error("db down"))
        .mockResolvedValue(0),
    };
    const sweep = new SignInDeletionSweep(
      signIns as unknown as SignInDeletions,
    );

    const first = sweep.sweep();
    await sweep.sweep();
    expect(signIns.retryDue).toHaveBeenCalledTimes(1);
    finish();
    await first;

    await expect(sweep.sweep()).resolves.toBeUndefined();
    await sweep.sweep();
    expect(signIns.retryDue).toHaveBeenCalledTimes(3);
  });
});
