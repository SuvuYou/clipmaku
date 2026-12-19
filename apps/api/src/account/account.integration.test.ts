import type { INestApplication } from "@nestjs/common";
import {
  AccountDeleted,
  ApiError,
  deleteAccountRoute,
} from "@linguastream/contracts";
import request from "supertest";
import {
  TEST_WEB_ORIGIN,
  createTestApp,
  fakeFirebaseAuth,
  type FakeFirebaseAuth,
} from "../test/auth-fakes";
import { AccountRepository } from "./account.repository";

describe("DELETE /api/user", () => {
  let app: INestApplication;
  let auth: FakeFirebaseAuth;
  let repository: {
    deleteUser: ReturnType<typeof vi.fn>;
    finishSignInDeletion: ReturnType<typeof vi.fn>;
    postponeSignInDeletion: ReturnType<typeof vi.fn>;
  };

  beforeEach(async () => {
    auth = fakeFirebaseAuth();
    repository = {
      deleteUser: vi.fn(async () => true),
      finishSignInDeletion: vi.fn(async () => undefined),
      postponeSignInDeletion: vi.fn(async () => 1),
    };
    app = await createTestApp({
      auth,
      providers: [{ token: AccountRepository, value: repository }],
    });
  });

  afterEach(async () => {
    await app.close();
  });

  it("serves the path in the contract", () => {
    expect(deleteAccountRoute.method).toBe("DELETE");
    expect(deleteAccountRoute.path).toBe("/api/user");
  });

  it("deletes the signed-in user's data and sign-in", async () => {
    const res = await request(app.getHttpServer())
      .delete("/api/user")
      .set("Cookie", "session=valid-session-cookie")
      .set("Origin", TEST_WEB_ORIGIN)
      .expect(200);
    expect(AccountDeleted.parse(res.body)).toEqual({ deleted: true });
    expect(repository.deleteUser).toHaveBeenCalledWith(
      "user-1",
      "firebase-uid-1",
    );
    expect(auth.deleteUser).toHaveBeenCalledWith("firebase-uid-1");
    expect(repository.finishSignInDeletion).toHaveBeenCalledWith(
      "firebase-uid-1",
    );
  });

  it("answers 401 without a session and deletes nothing", async () => {
    const res = await request(app.getHttpServer())
      .delete("/api/user")
      .set("Origin", TEST_WEB_ORIGIN)
      .expect(401);
    expect(ApiError.parse(res.body).error).toBeTruthy();
    expect(repository.deleteUser).not.toHaveBeenCalled();
  });

  it("refuses a request from another origin", async () => {
    await request(app.getHttpServer())
      .delete("/api/user")
      .set("Cookie", "session=valid-session-cookie")
      .set("Origin", "https://evil.example")
      .expect(403);
    expect(repository.deleteUser).not.toHaveBeenCalled();
  });
});
