"use server";

import { cookies, headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { AuthTokens } from "./session";
import { clearSessionCookies, setSessionCookies } from "./session";
import { authedFetch } from "./server-fetch";
import type { NotificationKey, Profile } from "./profile";

export interface FormState {
  ok?: boolean;
  message?: string;
  error?: string;
  fieldErrors?: Record<string, string>;
}

export async function updateProfileAction(_prev: FormState, form: FormData): Promise<FormState> {
  const body = {
    fullName: String(form.get("fullName") ?? "").trim(),
    phone: String(form.get("phone") ?? "").trim(),
    city: String(form.get("city") ?? ""),
  };
  const result = await authedFetch<Profile>("/api/me", { method: "PATCH", body: JSON.stringify(body) });
  if (!result.ok) return { error: result.detail, fieldErrors: result.fieldErrors };
  revalidatePath("/profile");
  return { ok: true, message: "Saved" };
}

export async function setNotificationAction(key: NotificationKey, value: boolean): Promise<FormState> {
  const result = await authedFetch<Profile>("/api/me/notifications", {
    method: "PATCH",
    body: JSON.stringify({ [key]: value }),
  });
  return result.ok ? { ok: true } : { error: result.detail };
}

/** Spring ends every session and returns a new one for this device; we store it so the user stays signed in here. */
export async function changePasswordAction(_prev: FormState, form: FormData): Promise<FormState> {
  const currentPassword = String(form.get("currentPassword") ?? "") || null;
  const newPassword = String(form.get("newPassword") ?? "");
  if (newPassword !== String(form.get("confirmPassword") ?? "")) {
    return { fieldErrors: { confirmPassword: "Passwords don't match" } };
  }
  const result = await authedFetch<AuthTokens>("/api/me/password", {
    method: "POST",
    body: JSON.stringify({ currentPassword, newPassword }),
    headers: { "User-Agent": (await headers()).get("user-agent") ?? "" },
  });
  if (!result.ok) return { error: result.detail, fieldErrors: result.fieldErrors };

  setSessionCookies(await cookies(), result.data);
  revalidatePath("/profile");
  return { ok: true, message: "Password updated. You've been signed out on your other devices." };
}

export async function signOutEverywhereAction() {
  await authedFetch<void>("/api/me/sessions/revoke-all", { method: "POST" });
  clearSessionCookies(await cookies());
  redirect("/login");
}
