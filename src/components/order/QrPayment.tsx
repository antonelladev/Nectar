"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { reportPayment } from "@/app/actions/order";

type Props = {
  number: string;
  token: string;
  status: "awaiting" | "reported" | "paid" | "not_required";
  qr: string | null;
  total: string;
  methodName: string;
  instructions: string | null;
};

/** Bank QR payment: shows the store's QR and the exact amount, then lets the customer say they paid. */
export function QrPayment({ number, token, status: initial, qr, total, methodName, instructions }: Props) {
  const router = useRouter();
  const [local, setStatus] = useState<Props["status"] | null>(null);
  // The server's status wins once staff mark it paid; otherwise show what the customer just reported.
  const status = initial === "paid" ? "paid" : (local ?? initial);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  // While we wait for the store to confirm, refresh every 15 s so the customer sees "Payment received" without reloading.
  useEffect(() => {
    if (status !== "reported") return;
    const t = setInterval(() => { if (document.visibilityState === "visible") router.refresh(); }, 15000);
    return () => clearInterval(t);
  }, [status, router]);

  const report = () => {
    setError(null);
    start(async () => {
      const res = await reportPayment(number, token);
      if (!res.ok) { setError(res.error); return; }
      setStatus(res.status as Props["status"]);
      router.refresh();
    });
  };

  if (status === "paid") {
    return (
      <div className="rounded-[2rem] bg-cream/[0.07] p-6 ring-1 ring-cream/15 md:p-8">
        <p className="eyebrow text-ink/60">Payment</p>
        <p className="mt-2 font-bold">Payment received. Thank you!</p>
        <p className="mt-1 text-sm text-ink/60">{methodName} · {total}</p>
      </div>
    );
  }

  return (
    <div className="rounded-[2rem] bg-cream p-6 text-ink ring-2 ring-forest md:p-8" aria-live="polite">
      <p className="eyebrow text-forest-600">{status === "reported" ? "Checking your payment" : "Pay with QR to confirm"}</p>
      {status === "awaiting" ? (
        <>
          <p className="mt-2 text-sm text-ink/70">Scan this QR from your bank app and pay exactly:</p>
          <p className="display mt-1 text-4xl tabular-nums">{total}</p>
          {qr ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qr} alt={`QR code to pay ${total}`} className="mx-auto mt-4 aspect-square w-full max-w-64 rounded-2xl bg-white object-contain p-2 ring-1 ring-ink/10" />
          ) : (
            <p className="mt-4 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900">Our QR is not available right now. Please contact us to pay.</p>
          )}
          <p className="mt-4 text-sm text-ink/70">In the transfer note, write <strong className="whitespace-nowrap">{number}</strong>.</p>
          {instructions && <p className="mt-1 text-xs text-ink/55">{instructions}</p>}
          {qr && (
            <a href={qr} download className="mt-3 inline-block text-xs font-bold uppercase tracking-wider text-forest-600 underline">Save QR image</a>
          )}
          <button type="button" onClick={report} disabled={pending}
            className="btn mt-5 w-full bg-forest text-cream hover:-translate-y-0.5 disabled:opacity-60">
            {pending ? "Sending…" : "I've paid"}
          </button>
          {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
          <p className="mt-3 text-xs text-ink/50">Your order is confirmed once we see the payment in our bank.</p>
        </>
      ) : (
        <p className="mt-2 text-sm text-ink/70">Thanks! We are checking that {total} arrived. We will confirm your order as soon as we see it in our bank. You can close this page: your order is saved, and this page updates by itself.</p>
      )}
    </div>
  );
}
