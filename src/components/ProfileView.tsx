"use client";

import Link from "next/link";
import { startTransition, useActionState, useState } from "react";
import { logoutAction } from "@/lib/auth-actions";
import { CITIES, type NotificationKey, type Profile } from "@/lib/profile";
import {
  changePasswordAction,
  setNotificationAction,
  signOutEverywhereAction,
  updateProfileAction,
  type FormState,
} from "@/lib/profile-actions";

const card = "rounded-[20px] border border-line bg-surface p-6 sm:p-8";
const input =
  "w-full rounded-xl border border-line-soft bg-black/30 px-4 py-3 text-ink outline-none placeholder:text-muted focus:border-accent disabled:opacity-60";

export function ProfileView({ profile }: { profile: Profile }) {
  const since = new Date(profile.memberSince).getFullYear();

  return (
    <main className="mx-auto grid max-w-7xl gap-10 px-6 pb-24 pt-12 lg:grid-cols-[320px_1fr]">
      {/* ---- sidebar */}
      <aside className="flex flex-col gap-6">
        <div className="flex items-center gap-4">
          <span className="flex h-[76px] w-[76px] items-center justify-center rounded-full bg-[#2b2350] font-display text-2xl font-bold">
            {profile.fullName.charAt(0).toUpperCase()}
          </span>
          <div>
            <p className="font-display text-lg font-bold">{profile.fullName}</p>
            <p className="text-sm text-soft">Member since {since}</p>
          </div>
        </div>
        <nav className="flex flex-col gap-1 text-lg">
          <a href="#personal" className="rounded-xl border border-line bg-surface px-5 py-4 font-bold">Personal details</a>
          <a href="#security" className="rounded-xl px-5 py-4 text-soft hover:text-ink">Password &amp; security</a>
          <a href="#notifications" className="rounded-xl px-5 py-4 text-soft hover:text-ink">Notifications</a>
          <Link href="/tickets" className="rounded-xl px-5 py-4 text-soft hover:text-ink">My tickets</Link>
          <form action={logoutAction}>
            <button type="submit" className="w-full rounded-xl px-5 py-4 text-left text-[#ff6b7a] hover:opacity-80">Sign out</button>
          </form>
        </nav>
      </aside>

      {/* ---- content */}
      <div className="flex flex-col gap-8">
        <h1 id="personal" className="scroll-mt-24 font-display text-5xl font-bold tracking-tight">Personal details</h1>
        <PersonalDetails profile={profile} />
        <Notifications profile={profile} />
        <Security profile={profile} />
      </div>
    </main>
  );
}

function PersonalDetails({ profile }: { profile: Profile }) {
  const [state, action, pending] = useActionState<FormState, FormData>(updateProfileAction, {});
  const fe = state.fieldErrors ?? {};

  // onSubmit instead of <form action>: React resets an action form after it succeeds, which would put
  // the old values back in the inputs. Here the inputs keep what was just saved.
  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    startTransition(() => action(data));
  };

  return (
    <form onSubmit={submit} className={card}>
      <div className="grid gap-6 md:grid-cols-3">
        <Labeled label="Full name" error={fe.fullName}>
          <input name="fullName" defaultValue={profile.fullName} required maxLength={120} className={input} autoComplete="name" />
        </Labeled>
        <Labeled label="Mobile number" error={fe.phone}>
          <input name="phone" type="tel" defaultValue={profile.phone ?? ""} placeholder="+94 7X XXX XXXX" className={input} autoComplete="tel" />
        </Labeled>
        <Labeled label="Email" hint={profile.emailVerified ? "Verified" : undefined}>
          {/* changing the email needs a verification step - not editable here */}
          <input value={profile.email} disabled readOnly className={input} />
        </Labeled>
        <Labeled label="City" error={fe.city}>
          <select name="city" defaultValue={profile.city ?? ""} className={input}>
            <option value="">Select a city</option>
            {CITIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </Labeled>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-end gap-4">
        <Status state={state} />
        <button type="reset" className="rounded-xl border border-line-soft px-7 py-4 hover:border-soft">Cancel</button>
        <button type="submit" disabled={pending}
                className="rounded-xl bg-accent px-7 py-4 font-bold text-accent-ink hover:bg-accent-hover disabled:opacity-60">
          {pending ? "Saving…" : "Save changes"}
        </button>
      </div>
    </form>
  );
}

const NOTIFICATIONS: { key: NotificationKey; title: string; text: string; note?: string }[] = [
  { key: "booking", title: "Booking confirmations", text: "Tickets and receipts by email",
    note: "Your e-tickets are always emailed - this only turns off receipts and booking updates." },
  { key: "onSale", title: "On-sale alerts", text: "When artists you follow announce shows" },
  { key: "reminder", title: "Event reminders", text: "SMS one day before the show" },
];

function Notifications({ profile }: { profile: Profile }) {
  const [prefs, setPrefs] = useState(profile.notifications);
  const [error, setError] = useState<string>();

  const toggle = async (key: NotificationKey, value: boolean) => {
    setPrefs((p) => ({ ...p, [key]: value }));        // tick moves at once...
    setError(undefined);
    const result = await setNotificationAction(key, value);
    if (result.error) {                                  // ...and goes back if saving failed
      setPrefs((p) => ({ ...p, [key]: !value }));
      setError(result.error);
    }
  };

  return (
    <section id="notifications" className={`${card} scroll-mt-24`}>
      <h2 className="mb-4 font-display text-2xl font-bold">Notifications</h2>
      {error && <p role="alert" className="text-sm text-warn">{error}</p>}
      <ul>
        {NOTIFICATIONS.map((n, i) => (
          <li key={n.key} className={`flex items-center justify-between gap-6 py-5 ${i > 0 ? "border-t border-line" : ""}`}>
            <label htmlFor={`n-${n.key}`} className="cursor-pointer">
              <span className="block text-lg">{n.title}</span>
              <span className="text-soft">{n.text}</span>
              {n.note && !prefs[n.key] && <span className="mt-1 block text-sm text-muted">{n.note}</span>}
            </label>
            <input
              id={`n-${n.key}`}
              type="checkbox"
              checked={prefs[n.key]}
              onChange={(e) => toggle(n.key, e.target.checked)}
              className="h-7 w-7 shrink-0 cursor-pointer accent-accent"
            />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Security({ profile }: { profile: Profile }) {
  const [state, action, pending] = useActionState<FormState, FormData>(changePasswordAction, {});
  const fe = state.fieldErrors ?? {};

  return (
    <section id="security" className={`${card} scroll-mt-24`}>
      <h2 className="font-display text-2xl font-bold">Password &amp; security</h2>
      <p className="mt-1 text-soft">
        {profile.googleLinked ? "You can sign in with Google" : "You sign in with email and password"}
        {profile.googleLinked && profile.hasPassword ? " or with your password." : "."}
      </p>

      <form action={action} className="mt-6 grid gap-6 md:grid-cols-3">
        {profile.hasPassword && (
          <Labeled label="Current password" error={fe.currentPassword}>
            <input name="currentPassword" type="password" required autoComplete="current-password" className={input} />
          </Labeled>
        )}
        <Labeled label={profile.hasPassword ? "New password" : "Set a password"} error={fe.newPassword}>
          <input name="newPassword" type="password" required minLength={8} maxLength={72} autoComplete="new-password" className={input} />
        </Labeled>
        <Labeled label="Confirm new password" error={fe.confirmPassword}>
          <input name="confirmPassword" type="password" required autoComplete="new-password" className={input} />
        </Labeled>
        <div className="flex flex-wrap items-center justify-end gap-4 md:col-span-3">
          <Status state={state} />
          <button type="submit" disabled={pending}
                  className="rounded-xl bg-accent px-7 py-4 font-bold text-accent-ink hover:bg-accent-hover disabled:opacity-60">
            {pending ? "Updating…" : profile.hasPassword ? "Change password" : "Set password"}
          </button>
        </div>
      </form>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
        <div>
          <p className="text-lg">Sign out everywhere</p>
          <p className="text-soft">Ends your session on every phone and computer, including this one.</p>
        </div>
        <form action={signOutEverywhereAction}>
          <button type="submit" className="rounded-xl border border-line-soft px-6 py-3 text-[#ff6b7a] hover:border-soft">
            Sign out everywhere
          </button>
        </form>
      </div>
    </section>
  );
}

function Labeled({ label, error, hint, children }: { label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-2">
      <span className="flex justify-between text-sm">
        {label}
        {hint && <span className="text-ok">{hint}</span>}
      </span>
      {children}
      {error && <span className="text-sm text-warn">{error}</span>}
    </label>
  );
}

function Status({ state }: { state: FormState }) {
  if (state.error) return <span role="alert" className="text-sm text-warn">{state.error}</span>;
  if (state.ok) return <span className="text-sm text-ok">{state.message ?? "Saved"}</span>;
  return null;
}
