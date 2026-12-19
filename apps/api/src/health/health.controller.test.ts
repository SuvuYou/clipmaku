import type { INestApplication } from "@nestjs/common";
import { HealthResponse } from "@linguastream/contracts";
import request from "supertest";
import { createTestApp } from "../test/auth-fakes";
import { HealthService } from "./health.service";

describe("GET /api/health", () => {
  let app: INestApplication;
  let result: HealthResponse;

  beforeAll(async () => {
    app = await createTestApp({
      providers: [
        { token: HealthService, value: { check: async () => result } },
      ],
    });
  });

  afterAll(async () => {
    await app.close();
  });

  it("answers 200 with the contract's shape, without credentials, when everything is up", async () => {
    result = { status: "ok", checks: { postgres: "ok", redis: "ok" } };
    const res = await request(app.getHttpServer())
      .get("/api/health")
      .expect(200);
    expect(HealthResponse.parse(res.body)).toEqual(result);
  });

  it("answers 503 and names the dependency that is down", async () => {
    result = { status: "down", checks: { postgres: "down", redis: "ok" } };
    const res = await request(app.getHttpServer())
      .get("/api/health")
      .expect(503);
    expect(HealthResponse.parse(res.body).checks.postgres).toBe("down");
  });
});
