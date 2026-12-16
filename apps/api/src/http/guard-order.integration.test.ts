import { Controller, Post, type INestApplication } from "@nestjs/common";
import request from "supertest";
import { TEST_WEB_ORIGIN, createTestApp } from "../test/auth-fakes";
import { IP_RATE_LIMIT, RateLimit } from "./rate-limit";

const COOKIE = "session=valid-session-cookie";
const OTHER_SITE = "https://other.example";

@Controller("test-guards")
class GuardsController {
  @Post("once")
  @RateLimit(1)
  once() {
    return { ok: true };
  }
}

describe("guard order: per-IP limit → auth → origin → per-user limit", () => {
  let app: INestApplication;
  const post = () => request(app.getHttpServer()).post("/api/test-guards/once");

  beforeEach(async () => {
    app = await createTestApp({ controllers: [GuardsController] });
  });

  afterEach(async () => {
    await app.close();
  });

  it("limits requests without a login per IP, across routes", async () => {
    for (let i = 0; i < IP_RATE_LIMIT.limit; i++) {
      await post().set("Origin", TEST_WEB_ORIGIN).expect(401);
    }
    await post().set("Origin", TEST_WEB_ORIGIN).expect(429);
    await request(app.getHttpServer()).get("/api/health").expect(429);
  });

  it("checks the login before the origin", async () => {
    await post().set("Origin", OTHER_SITE).expect(401);
  });

  it("checks the origin before counting the per-user limit", async () => {
    for (let i = 0; i < 3; i++) {
      await post().set("Cookie", COOKIE).set("Origin", OTHER_SITE).expect(403);
    }
    await post()
      .set("Cookie", COOKIE)
      .set("Origin", TEST_WEB_ORIGIN)
      .expect(201);
    await post()
      .set("Cookie", COOKIE)
      .set("Origin", TEST_WEB_ORIGIN)
      .expect(429);
  });
});
