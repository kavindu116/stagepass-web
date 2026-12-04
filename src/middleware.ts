/**
 * Runs before every page and /bff request:
 *  1. Access cookie gone but refresh cookie present -> refresh the session (rotates the refresh token)
 *     and pass the new access token on to THIS request too.
 *  2. Signed-out user opening a private page -> /login?next=<that page>.
 */
import { NextResponse, type NextRequest } from "next/server";
import { authRequest } from "@/lib/auth-api";
import { ACCESS_COOKIE, REFRESH_COOKIE, clearSessionCookies, setSessionCookies } from "@/lib/session";

const PRIVATE_PAGES = ["/checkout", "/booking", "/tickets", "/profile"];

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;
  const isPrivate = PRIVATE_PAGES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  const access = req.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = req.cookies.get(REFRESH_COOKIE)?.value;

  if (!access && refresh) {
    const result = await authRequest("refresh", { refreshToken: refresh }, req.headers.get("user-agent"));

    if (result.ok) {
      // Updates the Cookie header of this request, so server components / the proxy see the new token...
      req.cookies.set(ACCESS_COOKIE, result.data.accessToken);
      req.cookies.set(REFRESH_COOKIE, result.data.refreshToken);
      const res = NextResponse.next({ request: { headers: req.headers } });
      setSessionCookies(res.cookies, result.data);           // ...and the browser stores them for next time
      return res;
    }
    if (result.status === 409 || result.status === 0) {
      // 409: a parallel request refreshed a moment ago and its response carries the new cookies.
      // 0: backend unreachable. Either way don't sign the user out.
      return NextResponse.next();
    }
    // Refresh token expired/revoked: the session is over
    const res = isPrivate ? toLogin(req, pathname + search) : NextResponse.next();
    clearSessionCookies(res.cookies);
    return res;
  }

  if (!access && !refresh && isPrivate) {
    return toLogin(req, pathname + search);
  }
  return NextResponse.next();
}

function toLogin(req: NextRequest, next: string) {
  const url = new URL("/login", req.url);
  url.searchParams.set("next", next);
  return NextResponse.redirect(url);
}

export const config = {
  // everything except Next's own assets and files like /favicon.ico or /logo.svg
  matcher: ["/((?!_next/static|_next/image|.*\\.[a-zA-Z0-9]+$).*)"],
};
