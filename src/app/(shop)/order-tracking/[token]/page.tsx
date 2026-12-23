import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderDetails } from "@/components/shop/OrderDetails";
import { RememberOrder } from "@/components/shop/RememberOrder";
import { Timeline } from "@/components/shop/Timeline";
import { STATUS_BN } from "@/lib/bn";
import type { OrderStatus } from "@/lib/order-status";
import { getSiteInfo } from "@/services/catalog";
import { orderByToken } from "@/services/tracking";

export const metadata: Metadata = { title: "অর্ডার ট্র্যাকিং", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function Tracking({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [o, site] = await Promise.all([orderByToken(token), getSiteInfo()]);
  if (!o) notFound();
  return (
    <div className="mx-auto max-w-xl px-4 py-5">
      <RememberOrder number={o.number} token={o.token} at={o.createdAt} />
      <Link href="/track" className="text-sm font-medium text-brand underline">← সব অর্ডার</Link>
      <h1 className="mt-2 text-xl font-bold">অর্ডার ট্র্যাকিং</h1>
      <p className="text-sm text-muted">অর্ডার নম্বর <b className="select-all text-ink">{o.number}</b></p>
      <section className="card mt-4">
        <p className="mb-3 font-semibold text-brand-dark">{STATUS_BN[o.status as OrderStatus]}</p>
        {o.eta && o.status !== "delivered" && o.status !== "cancelled" && o.status !== "refunded" && <p className="mb-4 rounded-lg bg-cream px-3 py-2 text-sm">ডেলিভারির সম্ভাব্য সময়: <b>{o.eta}</b></p>}
        <Timeline status={o.status} history={o.history} />
      </section>
      <div className="mt-4"><OrderDetails o={o} /></div>
      {(site.phone || site.whatsapp) && <p className="card mt-4 text-sm">কোনো সমস্যা আছে? যোগাযোগ করুন: <b>{site.phone || site.whatsapp}</b></p>}
      <p className="mt-4 text-center text-xs text-muted">এই পেজের লিংকে আপনার ঠিকানা দেখা যায়, তাই লিংকটি অন্য কাউকে দেবেন না।</p>
    </div>
  );
}
