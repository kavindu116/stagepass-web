"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, type FormEvent } from "react";
import { createOrder } from "@/lib/client-api";

interface Props {
  holdId: string;
  eventId: string;
  seatIds: string[];
  defaultName?: string;
}

/**
 * Contact + attendee details -> POST /api/orders (PENDING order, seats still only HELD).
 * Personal details travel in the request body, never in the URL.
 */
export function CheckoutForm({ holdId, eventId, seatIds, defaultName }: Props) {
  const router = useRouter();
  const [sendAllToMe, setSendAllToMe] = useState(true);
  const [error, setError] = useState<{ text: string; repick?: boolean } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  // One key per checkout: double-clicks and retries return the SAME order
  const idempotencyKey = useRef<string>(crypto.randomUUID());

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (submitting) return;
    const data = new FormData(e.currentTarget);
    if (!data.get("terms")) {
      setError({ text: "Please accept the terms and refund policy to continue." });
      return;
    }
    setError(null);
    setSubmitting(true);

    const attendees = sendAllToMe
      ? []
      : seatIds
          .map((seat) => ({ seat, name: String(data.get(`attendee-${seat}`) ?? "").trim() }))
          .filter((a) => a.name);

    const res = await createOrder(
      {
        holdId,
        contact: {
          name: String(data.get("fullName") ?? "").trim(),
          email: String(data.get("email") ?? "").trim(),
          phone: String(data.get("phone") ?? "").trim() || undefined,
        },
        attendees,
      },
      idempotencyKey.current,
    );

    if (res.ok) {
      router.push(`/checkout/payment?order=${res.data.orderRef}`);
      return;
    }
    setSubmitting(false);
    const p = res.problem;
    if (p.status === 410) setError({ text: "Your seat hold has expired.", repick: true });
    else if (p.status === 409 && p.seats?.length) setError({ text: `Seat ${p.seats.join(", ")} is no longer available.`, repick: true });
    else if (p.status === 400) setError({ text: "Please check your name, email and phone number." });
    else setError({ text: p.detail ?? "Something went wrong. Please try again." });
  }

  return (
    <form id="checkout-form" onSubmit={onSubmit} className="flex flex-col gap-6">
      <section className="flex flex-col gap-[18px] rounded-[18px] border border-line bg-surface p-7">
        <div>
          <h2 className="text-lg font-bold">Contact details</h2>
          <p className="mt-1 text-sm text-muted">Your tickets will be sent here.</p>
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4">
          <Field id="fullName" label="Full name" defaultValue={defaultName} required maxLength={120} autoComplete="name" />
          <Field id="phone" label="Mobile number" placeholder="+94 7X XXX XXXX" type="tel" maxLength={20} autoComplete="tel" />
          <div className="col-span-full">
            <Field id="email" label="Email" placeholder="you@example.com" type="email" required maxLength={255} autoComplete="email" />
          </div>
        </div>
      </section>

      <section className="flex flex-col gap-4 rounded-[18px] border border-line bg-surface p-7">
        <h2 className="text-lg font-bold">Attendees</h2>
        <label className="flex items-center gap-2.5 text-[15px]">
          <input
            type="checkbox"
            checked={sendAllToMe}
            onChange={(e) => setSendAllToMe(e.target.checked)}
            className="h-[18px] w-[18px] accent-accent"
          />
          Send all tickets to me
        </label>
        {!sendAllToMe && (
          <div className="grid grid-cols-[repeat(auto-fit,minmax(240px,1fr))] gap-4">
            {seatIds.map((id) => (
              <Field key={id} id={`attendee-${id}`} label={`Seat ${id} – name (optional)`} maxLength={120} />
            ))}
          </div>
        )}
      </section>

      <label className="flex items-start gap-2.5 text-sm leading-normal text-soft">
        <input type="checkbox" name="terms" className="mt-0.5 h-[18px] w-[18px] accent-accent" />
        <span>
          I agree to the <a href="#" className="text-accent">terms</a> and{" "}
          <a href="#" className="text-accent">refund policy</a>.
        </span>
      </label>
      {submitting && <p className="text-sm text-muted" aria-live="polite">Creating your order…</p>}
      {error && (
        <p role="alert" className="rounded-xl border border-danger-line bg-danger-bg px-4 py-3 text-sm text-danger">
          {error.text}{" "}
          {error.repick && (
            <Link href={`/events/${eventId}/seats`} className="font-bold underline">
              Pick seats again
            </Link>
          )}
        </p>
      )}
    </form>
  );
}

function Field({ id, label, ...input }: { id: string; label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm text-soft">{label}</label>
      <input id={id} name={id} className="field" {...input} />
    </div>
  );
}
