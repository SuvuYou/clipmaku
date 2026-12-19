import { Logger } from "@nestjs/common";
import { RevocationCache } from "../auth/revocation-cache";
import { InMemoryUsageStore, fakeFirebaseAuth } from "../test/auth-fakes";
import type { UsageStore } from "../usage/usage-store";
import type { AccountRepository } from "./account.repository";
import { AccountService } from "./account.service";
import type { SignInDeletions } from "./sign-in-deletions";

const USER = { id: "user-1", firebaseUid: "firebase-uid-1" };

function setup() {
  const steps: string[] = [];
  const repository = {
    deleteUser: vi.fn(async () => {
      steps.push("delete data and queue sign-in deletion");
      return true;
    }),
  };
  const signIns = {
    attempt: vi.fn(async () => {
      steps.push("delete sign-in");
      return true;
    }),
  };
  const revocation = new RevocationCache(fakeFirebaseAuth());
  const forget = vi.spyOn(revocation, "forget");
  const usage = new InMemoryUsageStore();
  const service = new AccountService(
    repository as unknown as AccountRepository,
    signIns as unknown as SignInDeletions,
    revocation,
    usage as unknown as UsageStore,
  );

  return { service, repository, signIns, forget, usage, steps };
}

describe("AccountService", () => {
  beforeEach(() => {
    vi.spyOn(Logger.prototype, "log").mockImplementation(() => undefined);
    vi.spyOn(Logger.prototype, "warn").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("commits the data deletion first, then tries the sign-in deletion", async () => {
    const { service, repository, signIns, steps } = setup();

    await service.deleteAccount(USER);

    expect(repository.deleteUser).toHaveBeenCalledWith(
      "user-1",
      "firebase-uid-1",
    );
    expect(signIns.attempt).toHaveBeenCalledWith("firebase-uid-1");
    expect(steps).toEqual([
      "delete data and queue sign-in deletion",
      "delete sign-in",
    ]);
  });

  it("forgets the cached session check and removes the user's usage counters", async () => {
    const { service, forget, usage } = setup();
    await usage.add("usage:ai:user-1:2026-12-18", 2, 60);
    await usage.add("usage:ai:user-2:2026-12-18", 2, 60);

    await service.deleteAccount(USER);

    expect(forget).toHaveBeenCalledWith("firebase-uid-1");
    expect([...usage.values.keys()]).toEqual(["usage:ai:user-2:2026-12-18"]);
  });

  it("succeeds when the sign-in deletion fails, leaving it to the worker", async () => {
    const { service, signIns } = setup();
    signIns.attempt.mockRejectedValue(new Error("db down"));

    await expect(service.deleteAccount(USER)).resolves.toBeUndefined();
  });

  it("touches nothing else when the data deletion fails", async () => {
    const { service, repository, signIns, forget } = setup();
    repository.deleteUser.mockRejectedValue(new Error("db down"));

    await expect(service.deleteAccount(USER)).rejects.toThrow("db down");
    expect(signIns.attempt).not.toHaveBeenCalled();
    expect(forget).not.toHaveBeenCalled();
  });

  it("still succeeds when the usage counters can't be removed", async () => {
    const { service, usage } = setup();
    usage.failing = true;

    await expect(service.deleteAccount(USER)).resolves.toBeUndefined();
  });
});
