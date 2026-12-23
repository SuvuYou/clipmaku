import { inMemoryPersistence, initializeAuth } from "firebase/auth";
import { describe, expect, it, vi } from "vitest";

vi.mock("firebase/app", () => ({
  getApps: () => [],
  initializeApp: () => ({ name: "app" }),
}));

vi.mock("firebase/auth", () => ({
  inMemoryPersistence: { type: "NONE" },
  initializeAuth: vi.fn(() => ({ name: "auth" })),
}));

describe("browser Firebase auth", () => {
  it("starts without the popup resolver, which loads a script from apis.google.com", async () => {
    await import("./firebase");

    expect(vi.mocked(initializeAuth).mock.calls).toEqual([
      [{ name: "app" }, { persistence: inMemoryPersistence }],
    ]);
  });
});
