import { beforeEach, describe, expect, it, vi } from "vitest";

const firebase = vi.hoisted(() => ({
  apps: [] as unknown[],
  initializeApp: vi.fn(),
  cert: vi.fn((credentials: unknown) => credentials),
  getAuth: vi.fn(() => ({ name: "auth" })),
}));

vi.mock("firebase-admin/app", () => ({
  getApps: () => firebase.apps,
  initializeApp: (options: unknown) => {
    firebase.initializeApp(options);
    firebase.apps.push(options);
  },
  cert: firebase.cert,
}));
vi.mock("firebase-admin/auth", () => ({ getAuth: firebase.getAuth }));

describe("adminAuth", () => {
  beforeEach(() => {
    firebase.apps.length = 0;
    vi.clearAllMocks();
  });

  it("doesn't touch Firebase on import, so a build without credentials works", async () => {
    await import("./firebase-admin");
    expect(firebase.initializeApp).not.toHaveBeenCalled();
  });

  it("initializes once on first use, with the key's line breaks restored", async () => {
    vi.stubEnv("FIREBASE_ADMIN_PROJECT_ID", "project");
    vi.stubEnv("FIREBASE_ADMIN_CLIENT_EMAIL", "sa@project.iam");
    vi.stubEnv("FIREBASE_ADMIN_PRIVATE_KEY", "line1\\nline2");
    const { adminAuth } = await import("./firebase-admin");

    expect(adminAuth()).toEqual({ name: "auth" });
    adminAuth();

    expect(firebase.initializeApp).toHaveBeenCalledTimes(1);
    expect(firebase.cert).toHaveBeenCalledWith({
      projectId: "project",
      clientEmail: "sa@project.iam",
      privateKey: "line1\nline2",
    });
    vi.unstubAllEnvs();
  });
});
