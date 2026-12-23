import type { NextFunction, Request, Response } from "express";
import { currentTraceId, traceIdHeader } from "./trace";

const sentry = vi.hoisted(() => ({
  enabled: true,
  traceId: "0123456789abcdef0123456789abcdef",
}));

vi.mock("@sentry/nestjs", () => ({
  isEnabled: () => sentry.enabled,
  getCurrentScope: () => ({
    getPropagationContext: () => ({ traceId: sentry.traceId }),
  }),
}));

function run() {
  const headers: Record<string, string> = {};
  const res = {
    setHeader: (name: string, value: string) => (headers[name] = value),
  } as unknown as Response;
  const next = vi.fn() as NextFunction;
  traceIdHeader({} as Request, res, next);

  return { headers, next };
}

describe("trace id", () => {
  afterEach(() => {
    sentry.enabled = true;
  });

  it("is the request's Sentry trace and goes back in X-Trace-Id", () => {
    expect(currentTraceId()).toBe("0123456789abcdef0123456789abcdef");

    const { headers, next } = run();

    expect(headers["X-Trace-Id"]).toBe("0123456789abcdef0123456789abcdef");
    expect(next).toHaveBeenCalled();
  });

  it("is left out when Sentry is off, since there is no trace per request then", () => {
    sentry.enabled = false;

    expect(currentTraceId()).toBeUndefined();

    const { headers, next } = run();

    expect(headers).toEqual({});
    expect(next).toHaveBeenCalled();
  });
});
