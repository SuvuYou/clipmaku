import { describe, expect, it } from "vitest";
import { scrubBreadcrumb, scrubEvent, withoutQuery } from "./scrub.js";

describe("scrubEvent", () => {
  it("drops bodies, cookies, query strings and all but a few headers", () => {
    const event = scrubEvent({
      message: "boom",
      request: {
        method: "POST",
        url: "https://app.example/api/library/search?q=Angst%20haben",
        data: '{"lines":["Ich habe Angst"]}',
        cookies: { session: "secret" },
        query_string: "q=Angst%20haben",
        headers: {
          Cookie: "session=secret",
          Authorization: "Bearer token",
          "User-Agent": "Firefox",
          "sentry-trace": "0123456789abcdef0123456789abcdef-0123456789abcdef",
        },
      },
    });
    expect(event.request).toEqual({
      method: "POST",
      url: "https://app.example/api/library/search",
      headers: { "User-Agent": "Firefox" },
    });
    expect(event.message).toBe("boom");
  });

  it("keeps only the user's id", () => {
    expect(
      scrubEvent({ user: { id: "u1", email: "a@b.c", ip_address: "1.2.3.4" } })
        .user,
    ).toEqual({ id: "u1" });
    expect(scrubEvent({ user: { email: "a@b.c" } }).user).toEqual({});
  });

  it("scrubs breadcrumbs and drops console ones", () => {
    const event = scrubEvent({
      breadcrumbs: [
        { category: "console", message: "Ich habe Angst" },
        {
          category: "fetch",
          data: {
            method: "GET",
            url: "/api/library/search?q=Angst",
            status_code: 200,
            body: "Ich habe Angst",
          },
        },
      ],
    });
    expect(event.breadcrumbs).toEqual([
      {
        category: "fetch",
        data: { method: "GET", status_code: 200, url: "/api/library/search" },
      },
    ]);
  });
});

describe("scrubBreadcrumb", () => {
  it("leaves a breadcrumb without data as it is", () => {
    const crumb = { category: "navigation", message: "/library" };
    expect(scrubBreadcrumb(crumb)).toBe(crumb);
  });
});

describe("withoutQuery", () => {
  it("cuts the query and the fragment", () => {
    expect(withoutQuery("/a?b=1#c")).toBe("/a");
    expect(withoutQuery("/a#c")).toBe("/a");
    expect(withoutQuery("/a")).toBe("/a");
  });
});
