/**
 * Server-side calls to Spring's /api/auth endpoints. Used by the login/register server actions and by
 * middleware (token refresh). No React or Node-only imports here: middleware runs on the Edge runtime.
 */
import type { AuthTokens } from "./session";

const API_URL = (process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080").replace(/\/$/, "");

export type AuthResult =
  | { ok: true; data: AuthTokens }
  | { ok: false; status: number; detail: string; fieldErrors?: Record<string, string> };

export async function authRequest(
  action: "login" | "register" | "google" | "refresh" | "logout",
  body: Record<string, unknown>,
  userAgent?: string | null,
): Promise<AuthResult> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/auth/${action}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(userAgent ? { "User-Agent": userAgent } : {}),
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    return { ok: false, status: 0, detail: "Can't reach the Stagepass server. Is the backend running?" };
  }
  if (res.ok) {
    return res.status === 204 ? { ok: true, data: undefined as unknown as AuthTokens } : { ok: true, data: await res.json() };
  }
  const problem = await res.json().catch(() => ({}));
  return {
    ok: false,
    status: res.status,
    detail: problem?.detail ?? `Request failed (${res.status})`,
    fieldErrors: problem?.errors ?? problem?.fieldErrors,
  };
}
