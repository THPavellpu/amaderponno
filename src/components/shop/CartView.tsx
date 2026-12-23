"use client";

import { ShoppingBag, Ticket, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { taka } from "@/lib/format";
import { Price } from "./Price";
import { ProductImage } from "./ProductImage";
import { QtyStepper } from "./QtyStepper";
import { removeItem, setCoupon, setQty, useCoupon } from "./cart-store";
import { useQuote } from "./use-quote";

const PROBLEM: Record<string, string> = { soldout: "স্টক শেষ", offseason: "মৌসুম শেষ, এখন অর্ডার নেওয়া যাচ্ছে না", unavailable: "এই পণ্যটি আর পাওয়া যাচ্ছে না" };

export function CartView() {
  const { items, quote, loading, couponMsg, dismissCouponMsg } = useQuote();
  const applied = useCoupon();
  const [code, setCode] = useState("");
  const count = items.reduce((n, i) => n + i.q, 0);

  if (!items.length) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <ShoppingBag size={56} className="mx-auto text-brand/40" aria-hidden />
        <h1 className="mt-4 text-xl font-bold">আপনার কার্ট খালি</h1>
        <p className="mt-1 text-muted">পছন্দের পণ্য কার্টে যোগ করুন।</p>
        <Link href="/" className="btn-primary mt-6">কেনাকাটা শুরু করুন</Link>
      </div>
    );
  }

  const lines = (quote?.lines ?? []).filter((l) => items.some((i) => i.p === l.productId && i.v === l.variantId));
  const delivery = quote?.zones.length
    ? quote.zones.map((z) => `${z.name} ${taka(z.charge)}`).join(" · ")
    : null;

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-4 lg:grid-cols-[1fr_22rem]">
      <section aria-labelledby="cart-title">
        <h1 id="cart-title" className="mb-3 text-xl font-bold">আমার কার্ট ({count})</h1>
        <ul className={`divide-y divide-line rounded-card border border-line bg-white ${loading ? "opacity-70" : ""}`}>
          {lines.length === 0 && items.map((i) => <li key={i.p + i.v} className="h-24 animate-pulse bg-mint/50" aria-hidden />)}
          {lines.map((l) => {
            const q = items.find((i) => i.p === l.productId && i.v === l.variantId)?.q ?? l.qty;
            const bad = l.state !== "ok" && l.state !== "adjusted";
            return (
              <li key={l.productId + l.variantId} className="flex gap-3 p-3">
                <Link href={l.slug ? `/product/${l.slug}` : "#"} className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-mint sm:size-24">
                  <ProductImage src={l.image} alt={l.name} sizes="96px" className={bad ? "opacity-50" : ""} />
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="line-clamp-2 font-semibold leading-snug">{l.name}</p>
                      {l.variant && <p className="text-sm text-muted">{l.variant}</p>}
                    </div>
                    <button type="button" onClick={() => removeItem(l.productId, l.variantId)} aria-label={`${l.name} সরান`} className="-mr-2 -mt-1 flex size-11 shrink-0 items-center justify-center rounded-lg text-muted hover:text-sale"><Trash2 size={19} aria-hidden /></button>
                  </div>
                  {bad ? <p className="mt-1 text-sm font-medium text-sale">{PROBLEM[l.state]}</p> : (
                    <>
                      <div className="mt-1"><Price sale={l.unitPrice} list={l.listPrice} /></div>
                      {l.state === "adjusted" && <p className="mt-1 text-xs font-medium text-sale">স্টকে মাত্র {l.stock}টি আছে, তাই সংখ্যা কমানো হয়েছে</p>}
                      <div className="mt-2 flex items-center justify-between">
                        <QtyStepper value={q} onChange={(n) => setQty(l.productId, l.variantId, n)} max={Math.max(1, l.stock)} label={`${l.name} এর সংখ্যা`} />
                        <span className="font-semibold">{taka(l.unitPrice * q)}</span>
                      </div>
                    </>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <aside className="space-y-3 lg:sticky lg:top-20 lg:self-start" aria-label="অর্ডারের হিসাব">
        <form className="rounded-card border border-line bg-white p-3" onSubmit={(e) => { e.preventDefault(); const c = code.trim().toUpperCase(); if (c) { setCoupon(c); setCode(""); dismissCouponMsg(); } }}>
          <label htmlFor="coupon" className="mb-2 flex items-center gap-2 text-sm font-semibold"><Ticket size={18} className="text-brand" aria-hidden /> কুপন কোড আছে?</label>
          {applied && quote?.couponCode ? (
            <p className="flex items-center justify-between rounded-lg bg-mint px-3 py-2 text-sm font-semibold text-brand-dark">
              <span>{quote.couponCode} প্রয়োগ হয়েছে</span>
              <button type="button" className="min-h-9 text-sale" onClick={() => setCoupon("")}>বাদ দিন</button>
            </p>
          ) : (
            <div className="flex gap-2">
              <input id="coupon" value={code} onChange={(e) => { setCode(e.target.value); dismissCouponMsg(); }} placeholder="কোড লিখুন" autoCapitalize="characters" autoComplete="off" className="input uppercase" />
              <button className="btn-primary shrink-0" disabled={!code.trim()}>প্রয়োগ করুন</button>
            </div>
          )}
          {couponMsg && <p role="alert" className="mt-2 text-sm font-medium text-sale">{couponMsg}</p>}
        </form>

        <div className="space-y-2 rounded-card border border-line bg-white p-4 text-[15px]">
          <Row label="পণ্যের মোট মূল্য" value={quote ? taka(quote.subtotal) : "…"} />
          {quote && quote.couponDiscount > 0 && <Row label={`কুপন ছাড় (${quote.couponCode})`} value={`- ${taka(quote.couponDiscount)}`} tone="sale" />}
          <div className="flex justify-between gap-4 text-muted"><span>ডেলিভারি চার্জ</span><span className="text-right text-sm">ঠিকানা দিলে হিসাব হবে</span></div>
          {delivery && <p className="text-xs text-muted">{delivery}</p>}
          <div className="flex items-baseline justify-between border-t border-line pt-3 text-lg font-bold"><span>সর্বমোট</span><span>{quote ? taka(quote.subtotal - quote.couponDiscount) : "…"}</span></div>
          <p className="text-xs text-muted">ডেলিভারি চার্জ আলাদা, চেকআউটে যোগ হবে।</p>
        </div>

        {quote && !quote.canCheckout && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-sale">লাল চিহ্নিত পণ্যগুলো সরিয়ে এগিয়ে যান।</p>}
        <Link href="/checkout" aria-disabled={!quote?.canCheckout} className={`btn-primary min-h-12 w-full text-base ${quote?.canCheckout ? "" : "pointer-events-none opacity-50"}`}>চেকআউট করুন →</Link>
        <Link href="/" className="block text-center text-sm font-medium text-brand underline">আরও পণ্য দেখুন</Link>
      </aside>
    </div>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: "sale" }) {
  return <div className={`flex justify-between gap-4 ${tone === "sale" ? "font-medium text-sale" : ""}`}><span>{label}</span><span>{value}</span></div>;
}
