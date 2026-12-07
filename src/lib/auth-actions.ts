"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { authRequest } from "./auth-api";
import { REFRESH_COOKIE, clearSessionCookies, safeNext, setSessionCookies } from "./session";

export interface AuthFormState {
  error?: string;
  fieldErrors?: Record<string, string>;
  values?: { fullName?: string; email?: string; phone?: string };
}

export async function loginAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const email = String(form.get("email") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const values = { email };
  if (!email || !password) return { error: "Enter your email and password.", values };

  const result = await authRequest("login", { email, password }, (await headers()).get("user-agent"));
  if (!result.ok) return { error: result.detail, values };

  setSessionCookies(await cookies(), result.data);
  redirect(safeNext(form.get("next")));          // throws - must stay outside try/catch
}

export async function registerAction(_prev: AuthFormState, form: FormData): Promise<AuthFormState> {
  const fullName = String(form.get("fullName") ?? "").trim();
  const email = String(form.get("email") ?? "").trim();
  const phone = String(form.get("phone") ?? "").trim();
  const password = String(form.get("password") ?? "");
  const confirm = String(form.get("confirmPassword") ?? "");
  const values = { fullName, email, phone };

  if (password !== confirm) return { fieldErrors: { confirmPassword: "Passwords don't match" }, values };

  const result = await authRequest(
    "register",
    { fullName, email, password, phone: phone || null },
    (await headers()).get("user-agent"),
  );
  if (!result.ok) return { error: result.detail, fieldErrors: result.fieldErrors, values };

  setSessionCookies(await cookies(), result.data);
  redirect(safeNext(form.get("next")));
}

export async function logoutAction() {
  const store = await cookies();
  const refresh = store.get(REFRESH_COOKIE)?.value;
  if (refresh) await authRequest("logout", { refreshToken: refresh });   // revoke it server-side too
  clearSessionCookies(store);
  redirect("/");
}

/** Called by the Google button with the ID token ("credential") Google gave the browser. */
export async function googleSignInAction(credential: string, next: string): Promise<{ error?: string }> {
  const result = await authRequest("google", { credential }, (await headers()).get("user-agent"));
  if (!result.ok) return { error: result.detail };
  setSessionCookies(await cookies(), result.data);
  redirect(safeNext(next));
}
