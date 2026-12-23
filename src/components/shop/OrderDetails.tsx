import { bnDistrict, bnDivision, bnUnit } from "@/data/bd-districts";
import { PAYMENT_BN, bnDateTime } from "@/lib/bn";
import { taka } from "@/lib/format";
import type { OrderView } from "@/services/tracking";

export function OrderDetails({ o }: { o: OrderView }) {
  const c = o.customer;
  return (
    <div className="space-y-4">
      <section className="card">
        <h2 className="mb-2 font-semibold">অর্ডারের তথ্য</h2>
        <dl className="space-y-1.5 text-[15px]">
          <Row k="অর্ডার নম্বর" v={o.number} />
          <Row k="অর্ডারের তারিখ" v={bnDateTime(o.createdAt)} />
          <Row k="মোট পরিমাণ" v={taka(o.total)} />
          <Row k="পেমেন্ট পদ্ধতি" v="ক্যাশ অন ডেলিভারি" />
          <Row k="পেমেন্টের অবস্থা" v={PAYMENT_BN[o.paymentStatus as keyof typeof PAYMENT_BN] ?? o.paymentStatus} />
        </dl>
      </section>
      <section className="card">
        <h2 className="mb-2 font-semibold">ডেলিভারি ঠিকানা</h2>
        <p className="font-medium">{c.name}</p>
        <p>{c.phone}</p>
        <p className="mt-1 text-[15px] text-muted">{[c.address, c.area, c.upazila && bnUnit(c.district, c.upazila), bnDistrict(c.district), c.division && bnDivision(c.division)].filter(Boolean).join(", ")}</p>
        {c.note && <p className="mt-2 rounded-lg bg-cream p-2 text-sm">নির্দেশনা: {c.note}</p>}
      </section>
      <section className="card">
        <h2 className="mb-2 font-semibold">অর্ডারের পণ্যসমূহ</h2>
        <ul className="divide-y divide-line">
          {o.items.map((i, n) => (
            <li key={n} className="flex justify-between gap-3 py-2"><span>{i.name} <span className="text-muted">· {i.variant} × {i.quantity}</span></span><span className="shrink-0 font-medium">{taka(i.unitPrice * i.quantity)}</span></li>
          ))}
        </ul>
        <dl className="mt-2 space-y-1.5 border-t border-line pt-3 text-[15px]">
          <Row k="পণ্যের মোট মূল্য" v={taka(o.subtotal)} />
          {o.couponDiscount > 0 && <Row k={`কুপন ছাড় (${o.couponCode})`} v={`- ${taka(o.couponDiscount)}`} />}
          <Row k="ডেলিভারি চার্জ" v={o.deliveryCharge === 0 ? "ফ্রি" : taka(o.deliveryCharge)} />
          <div className="flex justify-between border-t border-line pt-2 text-lg font-bold"><dt>সর্বমোট</dt><dd>{taka(o.total)}</dd></div>
        </dl>
      </section>
    </div>
  );
}

const Row = ({ k, v }: { k: string; v: string }) => <div className="flex justify-between gap-4"><dt className="text-muted">{k}</dt><dd className="text-right font-medium">{v}</dd></div>;
