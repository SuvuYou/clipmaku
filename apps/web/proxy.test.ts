import { afterEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { proxy } from "./proxy";

function request(path: string, session?: string) {
  const req = new NextRequest(new URL(path, "http://localhost:3000"));
  if (session) req.cookies.set("session", session);
  return req;
}

function redirectTarget(res: Response) {
  const location = res.headers.get("location");
  return location ? new URL(location).pathname : null;
}

function redirectUrl(res: Response) {
  const location = res.headers.get("location");
  return location ? new URL(location) : null;
}

afterEach(() => vi.unstubAllEnvs());

describe("proxy", () => {
  it("sends signed-out users to sign-in", async () => {
    const res = await proxy(request("/dashboard/decks"));
    expect(redirectTarget(res)).toBe("/auth/signin");
  });

  it("remembers where signed-out users were going", async () => {
    const res = await proxy(request("/extension/connect?x=1"));
    const url = redirectUrl(res)!;
    expect(url.pathname).toBe("/auth/signin");
    expect(url.searchParams.get("next")).toBe("/extension/connect?x=1");
  });

  it("adds no next for the home page", async () => {
    const res = await proxy(request("/"));
    expect(redirectUrl(res)!.search).toBe("");
  });

  it("sends signed-in users on to a same-site next", async () => {
    const res = await proxy(
      request("/auth/signin?next=/extension/connect", "cookie"),
    );
    expect(redirectTarget(res)).toBe("/extension/connect");
  });

  it("ignores an off-site next", async () => {
    const res = await proxy(
      request("/auth/signin?next=//evil.example", "cookie"),
    );
    expect(redirectUrl(res)!.origin).toBe("http://localhost:3000");
    expect(redirectTarget(res)).toBe("/");
  });

  it("lets signed-in users through", async () => {
    const res = await proxy(request("/dashboard/decks", "cookie"));
    expect(redirectTarget(res)).toBeNull();
  });

  it("sends signed-in users away from the auth pages", async () => {
    const res = await proxy(request("/auth/signin", "cookie"));
    expect(redirectTarget(res)).toBe("/");
  });

  describe("with mocks", () => {
    it("treats a mocked user as signed in during development", async () => {
      vi.stubEnv("NODE_ENV", "development");
      vi.stubEnv("NEXT_PUBLIC_API_MOCKS", "user");

      const res = await proxy(request("/dashboard/decks"));

      expect(redirectTarget(res)).toBeNull();
    });

    it("still redirects when only other groups are mocked", async () => {
      vi.stubEnv("NODE_ENV", "development");
      vi.stubEnv("NEXT_PUBLIC_API_MOCKS", "watch");

      const res = await proxy(request("/dashboard/decks"));

      expect(redirectTarget(res)).toBe("/auth/signin");
    });

    it("never skips sign-in in production", async () => {
      vi.stubEnv("NODE_ENV", "production");
      vi.stubEnv("NEXT_PUBLIC_API_MOCKS", "all");

      const res = await proxy(request("/dashboard/decks"));

      expect(redirectTarget(res)).toBe("/auth/signin");
    });
  });

  describe("security headers", () => {
    it("sets a fresh nonce-based CSP on each page and hands the nonce to rendering", async () => {
      const first = await proxy(request("/dashboard", "cookie"));
      const second = await proxy(request("/dashboard", "cookie"));
      const csp = first.headers.get("content-security-policy")!;
      const nonce = /'nonce-([^']+)'/.exec(csp)![1];
      expect(second.headers.get("content-security-policy")).not.toBe(csp);
      expect(first.headers.get("x-middleware-request-x-nonce")).toBe(nonce);
      expect(
        first.headers.get("x-middleware-request-content-security-policy"),
      ).toBe(csp);
    });

    it("keeps search engines out and sets the other page headers, redirects included", async () => {
      for (const res of [
        await proxy(request("/dashboard", "cookie")),
        await proxy(request("/dashboard")),
      ]) {
        expect(res.headers.get("x-robots-tag")).toBe("noindex, nofollow");
        expect(res.headers.get("x-content-type-options")).toBe("nosniff");
        expect(res.headers.get("referrer-policy")).toBe(
          "strict-origin-when-cross-origin",
        );
        expect(res.headers.get("content-security-policy")).toContain(
          "frame-ancestors 'none'",
        );
      }
    });
  });
});
