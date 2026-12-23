import { describe, expect, it } from "vitest";
import { contentSecurityPolicy, newNonce } from "./headers";

const directive = (csp: string, name: string) =>
  csp.split("; ").find((d) => d.startsWith(`${name} `));

describe("contentSecurityPolicy", () => {
  it("allows only our scripts and those they load, through the nonce", () => {
    const csp = contentSecurityPolicy("abc", false);
    expect(directive(csp, "script-src")).toBe(
      "script-src 'self' 'nonce-abc' 'strict-dynamic'",
    );
    expect(csp).not.toContain("unsafe-eval");
    expect(directive(csp, "object-src")).toBe("object-src 'none'");
    expect(directive(csp, "frame-ancestors")).toBe("frame-ancestors 'none'");
    expect(csp).toContain("upgrade-insecure-requests");
  });

  it("lets in the YouTube player and thumbnails and Firebase sign-in, nothing else from outside", () => {
    const csp = contentSecurityPolicy("abc", false);
    expect(directive(csp, "frame-src")).toBe(
      "frame-src https://www.youtube.com",
    );
    expect(directive(csp, "img-src")).toBe(
      "img-src 'self' blob: data: https://i.ytimg.com",
    );
    expect(directive(csp, "connect-src")).toBe(
      "connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com",
    );
  });

  it("adds eval for React's development tools and keeps plain http in development", () => {
    const csp = contentSecurityPolicy("abc", true);
    expect(directive(csp, "script-src")).toContain("'unsafe-eval'");
    expect(csp).not.toContain("upgrade-insecure-requests");
  });
});

describe("newNonce", () => {
  it("makes a new value each time", () => {
    expect(newNonce()).not.toBe(newNonce());
  });
});
