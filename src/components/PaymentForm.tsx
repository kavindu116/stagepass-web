"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { CardIcon, LockIcon } from "./icons";
import { clearHold } from "./HoldTimer";
import type { ApiPaymentSession } from "@/lib/adapters";
import { createPaymentSession, simulatePayment } from "@/lib/client-api";

/**
 * SANDBOX:   POST a form to PayHere with the fields + hash the backend signed. PayHere redirects back to
 *            /booking/{ref}; the order is confirmed by PayHere's server-to-server notification, not by the browser.
 * SIMULATOR: (dev) the backend pretends to be PayHere and sends itself a signed notification.
 */
export function PaymentForm({ orderRef, amountLabel }: { orderRef: string; amountLabel: string }) {
  const router = useRouter();
  const [session, setSession] = useState<ApiPaymentSession | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    createPaymentSession(orderRef).then((res) => {
      if (res.ok) setSession(res.data);
      else setError(res.problem.status === 410 ? "Your seat hold has expired." : res.problem.detail ?? "Couldn't start the payment.");
    });
  }, [orderRef]);

  function submitToPayHere(s: ApiPaymentSession) {
    const form = document.createElement("form");
    form.method = "POST";
    form.action = s.actionUrl;
    Object.entries(s.fields).forEach(([name, value]) => {
      const input = document.createElement("input");
      input.type = "hidden";
      input.name = name;
      input.value = value;
      form.appendChild(input);
    });
    document.body.appendChild(form);
    form.submit(); // leaves the site -> PayHere's payment page
  }

  async function pay(outcome: "SUCCESS" | "FAILED" = "SUCCESS") {
    if (!session) return;
    setError(null);
    setProcessing(true);
    if (session.mode === "SANDBOX") {
      submitToPayHere(session);
      return;
    }
    const res = await simulatePayment(orderRef, outcome);
    if (res.ok && res.data.order.status === "CONFIRMED") {
      clearHold();
      router.push(`/booking/${orderRef}`);
      return;
    }
    setProcessing(false);
    setError(res.ok ? "Payment declined. Your seats are still held — try again." : res.problem.detail ?? "Payment failed.");
  }

  if (processing) {
    return (
      <div className="flex flex-col items-center gap-3.5 rounded-[18px] border border-line bg-surface p-10 text-center" aria-live="polite">
        <div className="h-[52px] w-[52px] animate-spin rounded-full border-[3px] border-line border-t-accent" />
        <strong className="text-[17px]">{session?.mode === "SANDBOX" ? "Taking you to PayHere…" : "Confirming your payment…"}</strong>
        <span className="text-sm leading-normal text-muted">Don&apos;t close this page.</span>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {session?.mode === "SIMULATOR" && (
        <div className="rounded-xl border border-warn-line bg-warn-bg px-4 py-3 text-sm text-warn">
          <strong>Test mode</strong> — payments are simulated, no real money moves.
        </div>
      )}

      <div className="flex items-center gap-4 rounded-2xl border-2 border-accent bg-violet-select p-[22px]">
        <CardIcon size={30} strokeWidth={1.8} className="text-accent" />
        <div className="flex flex-1 flex-col gap-0.5">
          <strong className="text-[17px]">Pay with PayHere</strong>
          <span className="text-sm text-soft">Visa, Mastercard, Amex, eZ Cash, mCash, Genie and more</span>
        </div>
      </div>

      <div className="flex items-start gap-3.5 rounded-[14px] border border-line bg-surface px-[22px] py-[18px] text-sm leading-relaxed text-soft">
        <LockIcon size={22} className="mt-px flex-none text-ok" />
        <span>
          You&apos;ll enter your card on PayHere&apos;s secure page. Stagepass never sees or stores your card number.
        </span>
      </div>

      {error && (
        <p role="alert" className="rounded-xl border border-danger-line bg-danger-bg px-4 py-3 text-sm text-danger">
          {error}
        </p>
      )}

      <button
        type="button"
        onClick={() => pay("SUCCESS")}
        disabled={!session}
        className="rounded-xl bg-accent p-[18px] text-[17px] font-bold text-accent-ink hover:bg-accent-hover disabled:cursor-not-allowed disabled:bg-line disabled:text-muted"
      >
        {session ? `Pay ${amountLabel}` : "Preparing payment…"}
      </button>

      {session?.mode === "SIMULATOR" && (
        <button type="button" onClick={() => pay("FAILED")} className="text-sm text-muted underline hover:text-ink">
          Simulate a declined card
        </button>
      )}
    </div>
  );
}
