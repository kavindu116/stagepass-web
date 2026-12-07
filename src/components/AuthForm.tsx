"use client";

import Link from "next/link";
import { useActionState } from "react";
import { loginAction, registerAction, type AuthFormState } from "@/lib/auth-actions";
import { GoogleButton } from "./GoogleButton";

type Mode = "login" | "register";

export function AuthForm({ mode, next }: { mode: Mode; next: string }) {
  const [state, formAction, pending] = useActionState<AuthFormState, FormData>(
    mode === "login" ? loginAction : registerAction,
    {},
  );
  const fe = state.fieldErrors ?? {};
  const v = state.values ?? {};
  const switchHref = `${mode === "login" ? "/register" : "/login"}?next=${encodeURIComponent(next)}`;

  return (
    <form action={formAction} className="flex flex-col gap-4" noValidate={false}>
      <input type="hidden" name="next" value={next} />

      {process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID && (
        <>
          <GoogleButton next={next} text={mode === "login" ? "continue_with" : "signup_with"} />
          <div className="flex items-center gap-3 text-xs uppercase tracking-wider text-muted">
            <span className="h-px flex-1 bg-line" /> or with email <span className="h-px flex-1 bg-line" />
          </div>
        </>
      )}

      {state.error && (
        <p role="alert" className="rounded-xl bg-warn-bg px-4 py-3 text-sm text-warn">
          {state.error}
        </p>
      )}

      {mode === "register" && (
        <Field label="Full name" name="fullName" autoComplete="name" defaultValue={v.fullName} error={fe.fullName} required />
      )}
      <Field label="Email" name="email" type="email" autoComplete="email" defaultValue={v.email} error={fe.email} required />
      {mode === "register" && (
        <Field label="Phone (optional)" name="phone" type="tel" autoComplete="tel" defaultValue={v.phone} error={fe.phone}
               placeholder="+94 77 123 4567" />
      )}
      <Field
        label="Password"
        name="password"
        type="password"
        autoComplete={mode === "login" ? "current-password" : "new-password"}
        error={fe.password}
        minLength={mode === "register" ? 8 : undefined}
        maxLength={72}
        required
      />
      {mode === "register" && (
        <Field label="Confirm password" name="confirmPassword" type="password" autoComplete="new-password"
               error={fe.confirmPassword} required />
      )}

      <button
        type="submit"
        disabled={pending}
        className="mt-2 rounded-xl bg-accent px-6 py-3.5 font-bold text-accent-ink hover:bg-accent-hover disabled:opacity-60"
      >
        {pending ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
      </button>

      <p className="text-center text-sm text-soft">
        {mode === "login" ? "New to Stagepass? " : "Already have an account? "}
        <Link href={switchHref} className="font-bold text-ink underline">
          {mode === "login" ? "Create an account" : "Sign in"}
        </Link>
      </p>
    </form>
  );
}

function Field({
  label,
  error,
  ...input
}: { label: string; error?: string } & React.InputHTMLAttributes<HTMLInputElement> & { name: string }) {
  const id = `f-${input.name}`;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm text-soft">
        {label}
      </label>
      <input
        id={id}
        {...input}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`rounded-xl border bg-surface px-4 py-3 text-ink outline-none focus:border-accent ${
          error ? "border-warn" : "border-line-soft"
        }`}
      />
      {error && (
        <span id={`${id}-error`} className="text-sm text-warn">
          {error}
        </span>
      )}
    </div>
  );
}
