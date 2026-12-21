import type { NextFunction, Request, Response } from "express";
import { requestId, requestIdOf } from "./request-id";

const setTag = vi.hoisted(() => vi.fn());
vi.mock("@sentry/nestjs", () => ({
  getIsolationScope: () => ({ setTag }),
}));

function run(header?: string) {
  const req = {
    header: (name: string) =>
      name.toLowerCase() === "x-request-id" ? header : undefined,
  } as unknown as Request;
  const headers: Record<string, string> = {};
  const res = {
    setHeader: (name: string, value: string) => (headers[name] = value),
  } as unknown as Response;
  const next = vi.fn() as NextFunction;
  requestId(req, res, next);
  return { req, headers, next };
}

describe("requestId", () => {
  beforeEach(() => setTag.mockClear());

  it("keeps Caddy's request id, answers with it and tags the Sentry scope", () => {
    const { req, headers, next } = run("0f8e2c4a-1b2c-4d5e-8f90-123456789abc");
    expect(requestIdOf(req)).toBe("0f8e2c4a-1b2c-4d5e-8f90-123456789abc");
    expect(headers["X-Request-Id"]).toBe(
      "0f8e2c4a-1b2c-4d5e-8f90-123456789abc",
    );
    expect(setTag).toHaveBeenCalledWith(
      "request_id",
      "0f8e2c4a-1b2c-4d5e-8f90-123456789abc",
    );
    expect(next).toHaveBeenCalled();
  });

  it("makes a new id when there is none or it looks wrong", () => {
    expect(requestIdOf(run().req)).toMatch(/^[0-9a-f-]{36}$/);
    const odd = run("<script>").req;
    expect(requestIdOf(odd)).not.toBe("<script>");
  });
});
