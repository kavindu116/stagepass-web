/**
 * BFF proxy: the browser calls /bff/api/... on the Next.js origin; this forwards the request to Spring
 * and adds "Authorization: Bearer <access token>" from the HttpOnly cookie. The browser never holds a token.
 *
 * middleware.ts runs first and refreshes an expired access token, so by the time we get here the cookie
 * is fresh (or the user is signed out and Spring answers 401).
 */
import type { NextRequest } from "next/server";
import { ACCESS_COOKIE } from "@/lib/session";

export const dynamic = "force-dynamic";

const API_URL = (process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080").replace(/\/$/, "");
const FORWARD_REQUEST_HEADERS = ["accept", "content-type", "idempotency-key"];
const FORWARD_RESPONSE_HEADERS = ["content-type", "content-disposition", "cache-control", "retry-after", "location", "www-authenticate"];

async function proxy(req: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;

  // Only the Spring API, and no "../" tricks to reach other paths (e.g. /actuator)
  if (path[0] !== "api" || path.some((p) => p === "." || p === ".." || p.includes("/"))) {
    return problem(404, "Not found", "Unknown API path");
  }
  // Defence in depth on top of SameSite=Lax: state-changing calls must come from our own pages
  if (req.method !== "GET" && req.method !== "HEAD") {
    const origin = req.headers.get("origin");
    if (origin && origin !== req.nextUrl.origin) {
      return problem(403, "Forbidden", "Cross-site request blocked");
    }
  }

  const headers = new Headers();
  for (const name of FORWARD_REQUEST_HEADERS) {
    const value = req.headers.get(name);
    if (value) headers.set(name, value);
  }
  const token = req.cookies.get(ACCESS_COOKIE)?.value;
  if (token) headers.set("authorization", `Bearer ${token}`);

  const init: RequestInit = { method: req.method, headers, cache: "no-store", redirect: "manual" };
  if (req.method !== "GET" && req.method !== "HEAD") {
    init.body = await req.arrayBuffer();
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${API_URL}/${path.map(encodeURIComponent).join("/")}${req.nextUrl.search}`, init);
  } catch {
    return problem(502, "Bad gateway", "Can't reach the Stagepass server. Is the backend running?");
  }

  const out = new Headers();
  for (const name of FORWARD_RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value) out.set(name, value);
  }
  // Streams the body through (works for JSON, the tickets PDF and QR PNGs)
  return new Response(upstream.body, { status: upstream.status, headers: out });
}

function problem(status: number, title: string, detail: string) {
  return Response.json({ type: "about:blank", title, status, detail }, {
    status,
    headers: { "content-type": "application/problem+json" },
  });
}

export { proxy as GET, proxy as POST, proxy as PUT, proxy as PATCH, proxy as DELETE };
