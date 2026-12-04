/**
 * Sign-in session, kept in two HttpOnly cookies on the Next.js side (the "BFF" pattern):
 *
 *   sp_at  short-lived access JWT   -> sent to Spring as "Authorization: Bearer ..."
 *   sp_rt  long-lived refresh token -> only ever sent to POST /api/auth/refresh
 *
 * HttpOnly = browser JavaScript can't read them, so an XSS bug can't steal the tokens.
 * SameSite=Lax = other websites can't make the browser send them with a POST (CSRF).
 *
 * Server-only: imported by middleware, route handlers, server actions and server components.
 */
import { cookies } from "next/headers";

export const ACCESS_COOKIE = "sp_at";
export const REFRESH_COOKIE = "sp_rt";

export type Role = "CUSTOMER" | "ORGANIZER" | "ADMIN";

export interface SessionUser {
  id: number;
  fullName: string;
  email: string;
  phone?: string | null;
  role: Role;
}

/** What Spring returns from /api/auth/register, /login and /refresh. */
export interface AuthTokens {
  accessToken: string;
  accessTokenExpiresAt: string;
  refreshToken: string;
  refreshTokenExpiresAt: string;
  user: SessionUser;
}

/** The part of Next's cookie stores we use (works for cookies() and NextResponse.cookies). */
interface CookieWriter {
  set(name: string, value: string, options?: Record<string, unknown>): unknown;
  delete(name: string): unknown;
}

const base = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

/** The access cookie disappears 30s before the JWT expires, so we refresh before Spring starts saying 401. */
export function setSessionCookies(store: CookieWriter, tokens: AuthTokens) {
  const accessExpires = new Date(new Date(tokens.accessTokenExpiresAt).getTime() - 30_000);
  store.set(ACCESS_COOKIE, tokens.accessToken, { ...base, expires: accessExpires });
  store.set(REFRESH_COOKIE, tokens.refreshToken, { ...base, expires: new Date(tokens.refreshTokenExpiresAt) });
}

export function clearSessionCookies(store: CookieWriter) {
  store.delete(ACCESS_COOKIE);
  store.delete(REFRESH_COOKIE);
}

export async function getAccessToken(): Promise<string | undefined> {
  return (await cookies()).get(ACCESS_COOKIE)?.value;
}

/**
 * Who is signed in - read from the access token's payload, for DISPLAY only (name in the header).
 * Never use this for permissions: Spring verifies the signature on every API call.
 */
export async function getSessionUser(): Promise<SessionUser | null> {
  const token = await getAccessToken();
  if (!token) return null;
  try {
    const b64 = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));       // works on Node and Edge
    const payload = JSON.parse(new TextDecoder().decode(bytes));
    return { id: Number(payload.sub), fullName: payload.name, email: payload.email, role: payload.role };
  } catch {
    return null;
  }
}

/**
 * Only allow redirects back into this site ("/tickets"), never to "//evil.com" or "https://evil.com"
 * (an "open redirect" would let a phishing link bounce users through our login page).
 */
export function safeNext(value: unknown, fallback = "/"): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return fallback;
  }
  return value;
}
