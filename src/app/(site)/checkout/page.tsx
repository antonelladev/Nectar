import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";
import { getPaymentMethods, getScheduleConfig, getSettings } from "@/lib/catalog/queries";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

export default async function CheckoutPage() {
  const [settings, paymentMethods, schedule] = await Promise.all([getSettings(), getPaymentMethods(), getScheduleConfig()]);
  return (
    <div className="min-h-screen bg-cream pb-24 pt-28 md:pt-36">
      <div className="mx-auto max-w-[1400px] px-5 md:px-10">
        <p className="eyebrow text-forest-600">Checkout</p>
        <h1 className="display mt-3 text-[clamp(3.5rem,9vw,8rem)]">Almost yours.</h1>
        <div className="mt-10 md:mt-14">
          <CheckoutForm
            settings={{
              pickupEnabled: settings.pickupEnabled, deliveryEnabled: settings.deliveryEnabled, deliveryFee: settings.deliveryFee,
              deliveryMinOrder: settings.deliveryMinOrder, deliveryNotes: settings.deliveryNotes, timezone: settings.timezone,
              locale: settings.locale, orderingOpen: settings.orderingOpen,
            }}
            paymentMethods={paymentMethods}
            daysAhead={schedule.daysAhead}
          />
        </div>
      </div>
    </div>
  );
}
