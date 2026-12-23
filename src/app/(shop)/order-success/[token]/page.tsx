import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OrderDetails } from "@/components/shop/OrderDetails";
import { RememberOrder } from "@/components/shop/RememberOrder";
import { Timeline } from "@/components/shop/Timeline";
import { getSiteInfo } from "@/services/catalog";
import { orderByToken } from "@/services/tracking";

export const metadata: Metadata = { title: "অর্ডার গ্রহণ করা হয়েছে", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function OrderSuccess({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [o, site] = await Promise.all([orderByToken(token), getSiteInfo()]);
  if (!o) notFound();
  return (
    <div className="mx-auto max-w-xl px-4 py-6">
      <RememberOrder number={o.number} token={o.token} at={o.createdAt} />
      <div className="text-center">
        <Image src="/brand/leaf.png" alt="" width={72} height={39} className="mx-auto" />
        <div className="mx-auto mt-3 flex size-16 items-center justify-center rounded-full bg-brand text-3xl text-white" aria-hidden>✓</div>
        <h1 className="mt-3 text-2xl font-bold text-brand-dark">অর্ডার গ্রহণ করা হয়েছে!</h1>
        <p className="mt-1 text-muted">ধন্যবাদ! আপনার অর্ডারটি সফলভাবে গ্রহণ করা হয়েছে।</p>
        <p className="mt-3 text-sm">অর্ডার নম্বর: <b className="select-all">{o.number}</b></p>
        <p className="text-sm text-muted">নম্বরটি সংরক্ষণ করুন। অর্ডার ট্র্যাক করতে এই নম্বর ও আপনার মোবাইল নাম্বার লাগবে।</p>
      </div>
      <section className="card mt-5"><h2 className="mb-3 font-semibold">অর্ডারের বর্তমান অবস্থা</h2><Timeline status={o.status} history={o.history} />{o.eta && <p className="mt-3 text-sm text-muted">ডেলিভারির সম্ভাব্য সময়: {o.eta}</p>}</section>
      <div className="mt-4"><OrderDetails o={o} /></div>
      {(site.phone || site.whatsapp) && <p className="mt-4 text-center text-sm text-muted">কোনো সমস্যা হলে যোগাযোগ করুন: {site.phone || site.whatsapp}</p>}
      <div className="mt-5 space-y-2">
        <Link href={`/order-tracking/${o.token}`} className="btn-primary min-h-12 w-full text-base">অর্ডার ট্র্যাক করুন</Link>
        <Link href="/" className="btn-outline min-h-12 w-full border-brand text-base text-brand">হোম পেজে ফিরে যান</Link>
      </div>
    </div>
  );
}
