"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { reportPayment } from "@/app/actions/order";
import { T, Tx } from "@/components/i18n/T";
import { useT } from "@/lib/i18n/client";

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
  const { t, tx } = useT();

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
        <p className="eyebrow text-ink/60"><T k="co.payment" /></p>
        <p className="mt-2 font-bold"><T k="qr.received" /></p>
        <p className="mt-1 text-sm text-ink/60"><Tx>{methodName}</Tx> · {total}</p>
      </div>
    );
  }

  return (
    <div className="rounded-[2rem] bg-cream p-6 text-ink ring-2 ring-forest md:p-8" aria-live="polite">
      <p className="eyebrow text-forest-600"><T k={status === "reported" ? "qr.checking" : "qr.pay"} /></p>
      {status === "awaiting" ? (
        <>
          <p className="mt-2 text-sm text-ink/70"><T k="qr.scan" /></p>
          <p className="display mt-1 text-4xl tabular-nums">{total}</p>
          {qr ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={qr} alt={t("qr.alt", { total })} className="mx-auto mt-4 aspect-square w-full max-w-64 rounded-2xl bg-white object-contain p-2 ring-1 ring-ink/10" />
          ) : (
            <p className="mt-4 rounded-2xl bg-amber-50 p-4 text-sm text-amber-900"><T k="qr.missing" /></p>
          )}
          <p className="mt-4 text-sm text-ink/70"><T k="qr.note" /> <strong className="whitespace-nowrap">{number}</strong>.</p>
          {instructions && <p className="mt-1 text-xs text-ink/55">{tx(instructions)}</p>}
          {qr && (
            <a href={qr} download className="mt-3 inline-block text-xs font-bold uppercase tracking-wider text-forest-600 underline"><T k="qr.save" /></a>
          )}
          <button type="button" onClick={report} disabled={pending}
            className="btn mt-5 w-full bg-forest text-cream hover:-translate-y-0.5 disabled:opacity-60">
            <T k={pending ? "qr.sending" : "qr.paid"} />
          </button>
          {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
          <p className="mt-3 text-xs text-ink/50"><T k="qr.confirmedWhen" /></p>
        </>
      ) : (
        <p className="mt-2 text-sm text-ink/70"><T k="qr.thanks" vars={{ total }} /></p>
      )}
    </div>
  );
}
