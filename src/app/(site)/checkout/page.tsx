import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { serverClient } from "@/lib/supabase/server";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { T } from "@/components/i18n/T";
import {
  getPaymentMethods,
  getScheduleConfig,
  getSettings,
} from "@/lib/catalog/queries";

export const metadata: Metadata = {
  title: "Checkout",
  robots: { index: false },
};

export default function CheckoutPage() {
  return (
    <div className="min-h-screen bg-cream pb-20 pt-24 md:pb-24 md:pt-36">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <p className="eyebrow text-forest-600"><T k="nav.checkout" /></p>
        <h1 className="display mt-2 text-[clamp(2.6rem,11vw,8rem)] leading-[0.9] md:mt-3">
          <T k="co.almost" />
        </h1>
        <div className="mt-7 md:mt-14">
          <Suspense
            fallback={<div className="min-h-[60vh]" aria-busy="true" />}
          >
            <SignedInCheckout />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

/** Ordering needs an account: signed-out visitors go to sign in / sign up and come straight back here. */
async function SignedInCheckout() {
  const { data: auth } = await (await serverClient()).auth.getUser();
  if (!auth.user) redirect("/cuenta/entrar?next=/checkout");
  const [settings, paymentMethods, schedule] = await Promise.all([
    getSettings(),
    getPaymentMethods(),
    getScheduleConfig(),
  ]);
  const name =
    typeof auth.user.user_metadata?.full_name === "string"
      ? auth.user.user_metadata.full_name
      : "";
  return (
    <CheckoutForm
      defaultName={name}
      settings={{
        pickupEnabled: settings.pickupEnabled,
        deliveryEnabled: settings.deliveryEnabled,
        deliveryFee: settings.deliveryFee,
        deliveryMinOrder: settings.deliveryMinOrder,
        deliveryNotes: settings.deliveryNotes,
        timezone: settings.timezone,
        locale: settings.locale,
        orderingOpen: settings.orderingOpen,
      }}
      paymentMethods={paymentMethods.filter((m) => {
        // An expired bank QR is not offered (the database refuses it too).
        if (m.kind !== "bank_qr" || !m.qr_expires_on) return true;
        const today = new Intl.DateTimeFormat("en-CA", { timeZone: settings.timezone }).format(new Date());
        return m.qr_expires_on >= today;
      })}
      daysAhead={schedule.daysAhead}
    />
  );
}
