"use client";

import Script from "next/script";
import { useCallback, useRef, useState, useTransition } from "react";
import { googleSignInAction } from "@/lib/auth-actions";

/**
 * Google Identity Services button. Google gives the browser an ID token ("credential"); we hand it to a
 * server action, Spring verifies it with Google's public keys and signs the user in. No Google secret
 * is needed anywhere - the client ID is public.
 */
const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

interface GoogleId {
  initialize(config: { client_id: string; callback: (r: { credential: string }) => void; ux_mode?: "popup" }): void;
  renderButton(el: HTMLElement, options: Record<string, unknown>): void;
}
declare global {
  interface Window {
    google?: { accounts: { id: GoogleId } };
  }
}

export function GoogleButton({ next, text = "continue_with" }: { next: string; text?: "continue_with" | "signup_with" }) {
  const box = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string>();
  const [pending, startTransition] = useTransition();

  const render = useCallback(() => {
    const gid = window.google?.accounts.id;
    if (!gid || !box.current || !CLIENT_ID) return;
    gid.initialize({
      client_id: CLIENT_ID,
      ux_mode: "popup",
      callback: ({ credential }) =>
        startTransition(async () => {
          setError(undefined);
          const result = await googleSignInAction(credential, next);   // redirects on success
          if (result?.error) setError(result.error);
        }),
    });
    box.current.innerHTML = "";
    gid.renderButton(box.current, {
      theme: "filled_black",
      size: "large",
      shape: "pill",
      text,
      width: Math.min(box.current.offsetWidth || 360, 400),
    });
  }, [next, text]);

  if (!CLIENT_ID) return null;   // Google sign-in not configured: show nothing

  return (
    <div className="flex flex-col items-center gap-2">
      <Script src="https://accounts.google.com/gsi/client" strategy="afterInteractive" onReady={render} />
      <div ref={box} className={`flex min-h-[44px] w-full justify-center ${pending ? "pointer-events-none opacity-60" : ""}`} />
      {pending && <p className="text-sm text-soft">Signing you in…</p>}
      {error && (
        <p role="alert" className="text-sm text-warn">
          {error}
        </p>
      )}
    </div>
  );
}
