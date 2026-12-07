/**
 * Server-side call to Spring as the signed-in user (server actions, server components).
 * 401 -> the session is gone, send the user to sign in.
 */
import { redirect } from "next/navigation";
import { getAccessToken } from "./session";

const API_URL = (process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080").replace(/\/$/, "");

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; detail: string; fieldErrors?: Record<string, string> };

export async function authedFetch<T>(path: string, init: RequestInit = {}): Promise<ApiResult<T>> {
  const token = await getAccessToken();
  if (!token) redirect("/login?next=/profile");

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      ...init,
      cache: "no-store",
      headers: { Accept: "application/json", "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...init.headers },
    });
  } catch {
    return { ok: false, status: 0, detail: "Can't reach the Stagepass server. Is the backend running?" };
  }
  if (res.status === 401) redirect("/login?next=/profile");
  if (res.ok) return { ok: true, data: res.status === 204 ? (undefined as T) : ((await res.json()) as T) };

  const problem = await res.json().catch(() => ({}));
  return { ok: false, status: res.status, detail: problem?.detail ?? `Request failed (${res.status})`, fieldErrors: problem?.errors };
}
