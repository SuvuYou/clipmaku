import { NextRequest, NextResponse } from "next/server";
import { safeNextPath } from "@/helpers/safe-next-path";
import { isGroupMocked } from "@/mocks/config";
import {
  PAGE_HEADERS,
  contentSecurityPolicy,
  newNonce,
} from "@/lib/security/headers";

export async function proxy(req: NextRequest) {
  const nonce = newNonce();
  const csp = contentSecurityPolicy(nonce);
  const session = req.cookies.get("session")?.value;
  const isAuthPage = req.nextUrl.pathname.startsWith("/auth");

  const isMockSignedIn = isGroupMocked("user");

  if (!session && !isAuthPage && !isMockSignedIn) {
    const signIn = new URL("/auth/signin", req.url);

    if (req.nextUrl.pathname !== "/") {
      signIn.searchParams.set(
        "next",
        req.nextUrl.pathname + req.nextUrl.search,
      );
    }

    return withPageHeaders(NextResponse.redirect(signIn), csp);
  }

  if (session && isAuthPage) {
    return withPageHeaders(
      NextResponse.redirect(
        new URL(safeNextPath(req.nextUrl.searchParams.get("next")), req.url),
      ),
      csp,
    );
  }

  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);

  return withPageHeaders(
    NextResponse.next({ request: { headers: requestHeaders } }),
    csp,
  );
}

export const config = {
  matcher: ["/((?!api|monitoring|_next/static|_next/image|favicon.ico).*)"],
};

function withPageHeaders(res: NextResponse, csp: string): NextResponse {
  res.headers.set("Content-Security-Policy", csp);

  for (const [name, value] of Object.entries(PAGE_HEADERS))
    res.headers.set(name, value);

  return res;
}
