import { Logger } from "@nestjs/common";
import { fakeFirebaseAuth } from "../test/auth-fakes";
import type { AccountRepository } from "./account.repository";
import {
  ALERT_AFTER_ATTEMPTS,
  MAX_RETRY_DELAY_MS,
  SignInDeletions,
  retryDelayMs,
} from "./sign-in-deletions";

const NOW = new Date("2026-12-19T10:00:00Z");

function setup(pending: { firebaseUid: string; attempts: number }[] = []) {
  const repository = {
    dueSignInDeletions: vi.fn(async () => pending),
    finishSignInDeletion: vi.fn(async () => undefined),
    postponeSignInDeletion: vi.fn<AccountRepository["postponeSignInDeletion"]>(
      async () => 1,
    ),
  };
  const auth = fakeFirebaseAuth();
  const signIns = new SignInDeletions(
    repository as unknown as AccountRepository,
    auth,
  );

  return { signIns, repository, auth };
}

describe("SignInDeletions", () => {
  let warn: ReturnType<typeof vi.spyOn>;
  let error: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    warn = vi
      .spyOn(Logger.prototype, "warn")
      .mockImplementation(() => undefined);
    error = vi
      .spyOn(Logger.prototype, "error")
      .mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("deletes the Firebase user and clears the outbox row", async () => {
    const { signIns, repository, auth } = setup();

    await expect(signIns.attempt("uid-1", 0, NOW)).resolves.toBe(true);

    expect(auth.deleteUser).toHaveBeenCalledWith("uid-1");
    expect(repository.finishSignInDeletion).toHaveBeenCalledWith("uid-1");
  });

  it("counts a Firebase user that is already gone as done", async () => {
    const { signIns, repository, auth } = setup();
    auth.deleteUser.mockRejectedValue(
      Object.assign(new Error("gone"), { code: "auth/user-not-found" }),
    );

    await expect(signIns.attempt("uid-1", 0, NOW)).resolves.toBe(true);
    expect(repository.finishSignInDeletion).toHaveBeenCalledWith("uid-1");
  });

  it("keeps the row and pushes the next try back when Firebase fails, logging only the code", async () => {
    const { signIns, repository, auth } = setup();
    auth.deleteUser.mockRejectedValue(
      Object.assign(new Error("secret detail"), { code: "app/network-error" }),
    );

    await expect(signIns.attempt("uid-1", 2, NOW)).resolves.toBe(false);

    expect(repository.finishSignInDeletion).not.toHaveBeenCalled();
    expect(repository.postponeSignInDeletion).toHaveBeenCalledWith(
      "uid-1",
      new Date(NOW.getTime() + retryDelayMs(2)),
      "app/network-error",
    );
    expect(String(warn.mock.calls[0]![0])).toContain("app/network-error");
    expect(String(warn.mock.calls[0]![0])).not.toContain("secret");
  });

  it("logs an error once a deletion keeps failing", async () => {
    const { signIns, repository, auth } = setup();
    auth.deleteUser.mockRejectedValue(
      Object.assign(new Error("down"), { code: "app/network-error" }),
    );
    repository.postponeSignInDeletion.mockResolvedValue(ALERT_AFTER_ATTEMPTS);

    await signIns.attempt("uid-1", ALERT_AFTER_ATTEMPTS - 1, NOW);

    expect(error).toHaveBeenCalled();
  });

  it("retries every due row and reports how many went through", async () => {
    const { signIns, repository, auth } = setup([
      { firebaseUid: "uid-1", attempts: 0 },
      { firebaseUid: "uid-2", attempts: 3 },
    ]);
    auth.deleteUser.mockImplementation(async (uid: string) => {
      if (uid === "uid-2") throw Object.assign(new Error("x"), { code: "c" });
    });

    await expect(signIns.retryDue(NOW)).resolves.toBe(1);

    expect(repository.dueSignInDeletions).toHaveBeenCalledWith(NOW, 20);
    expect(repository.postponeSignInDeletion).toHaveBeenCalledWith(
      "uid-2",
      new Date(NOW.getTime() + retryDelayMs(3)),
      "c",
    );
  });
});

describe("retryDelayMs", () => {
  it("doubles from a minute and stops at an hour", () => {
    expect(retryDelayMs(0)).toBe(60_000);
    expect(retryDelayMs(1)).toBe(120_000);
    expect(retryDelayMs(10)).toBe(MAX_RETRY_DELAY_MS);
  });
});
