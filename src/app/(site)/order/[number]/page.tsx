import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { z } from "zod";
import { publicClient } from "@/lib/supabase/public";
import { getSettings } from "@/lib/catalog/queries";
import { ThankYou, type PublicOrder } from "@/components/order/ThankYou";

export const metadata: Metadata = { title: "Thank you", robots: { index: false, follow: false } };

export default function OrderPage(props: PageProps<"/order/[number]">) {
  return (
    <Suspense fallback={<div className="min-h-[100svh] bg-ivory" aria-busy="true" />}>
      <OrderContent {...props} />
    </Suspense>
  );
}

async function OrderContent({ params, searchParams }: PageProps<"/order/[number]">) {
  const [{ number }, sp] = await Promise.all([params, searchParams]);
  const token = z.uuid().safeParse(sp.t);
  if (!/^NECTAR-\d{4}-\d{4,}$/.test(number) || !token.success) notFound();
  const [{ data, error }, settings] = await Promise.all([
    publicClient().rpc("get_public_order", { p_number: number, p_token: token.data }),
    getSettings(),
  ]);
  if (error || !data) notFound();
  return <ThankYou order={data as PublicOrder} token={token.data} timezone={settings.timezone} locale={settings.locale} />;
}
