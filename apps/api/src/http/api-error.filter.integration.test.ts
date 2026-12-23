import {
  BadRequestException,
  Controller,
  Get,
  Logger,
  NotFoundException,
  type INestApplication,
} from "@nestjs/common";
import request from "supertest";
import type { MockInstance } from "vitest";
import { PublicRoute } from "../auth/public.decorator";
import { createTestApp } from "../test/auth-fakes";

const TRACE_ID = "0123456789abcdef0123456789abcdef";

vi.mock("../observability/trace", async (original) => ({
  ...(await original<typeof import("../observability/trace")>()),
  currentTraceId: () => TRACE_ID,
}));

@PublicRoute(true)
@Controller("test-errors")
class ErrorsController {
  @Get("crash")
  crash() {
    throw new Error("secret transcript line");
  }

  @Get("prisma")
  prisma() {
    throw Object.assign(
      new Error("Unique constraint failed on lemma 'geheim'"),
      {
        name: "PrismaClientKnownRequestError",
        code: "P2002",
      },
    );
  }

  @Get("own")
  own() {
    throw new NotFoundException({ error: "Nothing to undo" });
  }

  @Get("builtin")
  builtin() {
    throw new BadRequestException("Pick a list first");
  }
}

describe("ApiErrorFilter", () => {
  let app: INestApplication;
  let logged: MockInstance;

  beforeEach(async () => {
    logged = vi
      .spyOn(Logger.prototype, "error")
      .mockImplementation(() => undefined);
    app = await createTestApp({ controllers: [ErrorsController] });
  });

  afterEach(async () => {
    await app.close();
    logged.mockRestore();
  });

  it("answers an unexpected error with a bare 500 in the ApiError shape", async () => {
    const res = await request(app.getHttpServer()).get(
      "/api/test-errors/crash",
    );

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: "Internal server error" });
  });

  it("logs only the error's name and code with the trace id, never its message", async () => {
    await request(app.getHttpServer()).get("/api/test-errors/crash");
    await request(app.getHttpServer()).get("/api/test-errors/prisma");

    const lines = logged.mock.calls.map((call) => call.map(String).join(" "));
    expect(lines).toEqual([
      `Unhandled Error (trace ${TRACE_ID})`,
      `Unhandled PrismaClientKnownRequestError (P2002) (trace ${TRACE_ID})`,
    ]);
    expect(lines.join("\n")).not.toMatch(/secret|geheim/);
  });

  it("passes an error the code threw with an ApiError body through unchanged", async () => {
    const res = await request(app.getHttpServer()).get("/api/test-errors/own");

    expect(res.status).toBe(404);
    expect(res.body).toEqual({ error: "Nothing to undo" });
    expect(logged).not.toHaveBeenCalled();
  });

  it("turns Nest's own exception bodies into the ApiError shape", async () => {
    const builtin = await request(app.getHttpServer()).get(
      "/api/test-errors/builtin",
    );
    const unknownRoute = await request(app.getHttpServer()).get(
      "/api/test-errors/nope",
    );

    expect(builtin.status).toBe(400);
    expect(builtin.body).toEqual({ error: "Pick a list first" });
    expect(unknownRoute.status).toBe(404);
    expect(unknownRoute.body).toEqual({
      error: "Cannot GET /api/test-errors/nope",
    });
  });
});
