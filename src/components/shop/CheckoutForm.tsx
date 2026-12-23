"use client";

import { Banknote } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { submitOrder } from "@/app/(shop)/actions";
import type { geoForForm } from "@/data/bd-districts";
import { taka } from "@/lib/format";
import { normalizePhone, PHONE_RE } from "@/lib/phone";
import { addressStore, clearCart, rememberOrder, setCoupon, useCoupon } from "./cart-store";
import { useMounted } from "./use-mounted";
import { useQuote } from "./use-quote";

type Geo = ReturnType<typeof geoForForm>;
type Fields = { name: string; phone: string; division: string; district: string; upazila: string; area: string; address: string; note: string };
const BLANK: Fields = { name: "", phone: "", division: "", district: "", upazila: "", area: "", address: "", note: "" };

export function CheckoutForm({ geo }: { geo: Geo }) {
  return useMounted() ? <Inner geo={geo} /> : <p className="py-16 text-center text-muted">লোড হচ্ছে…</p>;
}

function Inner({ geo }: { geo: Geo }) {
  const router = useRouter();
  const [f, setF] = useState<Fields>(() => ({ ...BLANK, ...addressStore.get() }));
  const [errors, setErrors] = useState<Partial<Record<keyof Fields, string>>>({});
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [requestId] = useState(() => crypto.randomUUID());
  const coupon = useCoupon();
  const { items, quote, loading } = useQuote(f.district || undefined);

  const set = (k: keyof Fields, v: string) => { setF((p) => ({ ...p, [k]: v })); setErrors((e) => ({ ...e, [k]: undefined })); };
  const districts = geo.divisions.find((d) => d.en === f.division)?.districts ?? [];
  const units = geo.units[f.district] ?? [];
  const upazilas = units.filter((u) => u[2] === "u");
  const thanas = units.filter((u) => u[2] === "t");

  if (!items.length && !busy) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-xl font-bold">আপনার কার্ট খালি</h1>
        <Link href="/" className="btn-primary mt-6">কেনাকাটা শুরু করুন</Link>
      </div>
    );
  }

  function validate() {
    const e: typeof errors = {};
    if (f.name.trim().length < 2) e.name = "আপনার নাম লিখুন";
    if (!PHONE_RE.test(normalizePhone(f.phone))) e.phone = "সঠিক মোবাইল নাম্বার দিন (যেমন: 01712345678)";
    if (!f.division) e.division = "বিভাগ বেছে নিন";
    if (!f.district) e.district = "জেলা বেছে নিন";
    if (!f.upazila) e.upazila = "থানা/উপজেলা বেছে নিন";
    if (f.address.trim().length < 5) e.address = "সম্পূর্ণ ঠিকানা লিখুন (বাড়ি, রোড, এলাকা)";
    setErrors(e);
    const first = (Object.keys(e) as (keyof Fields)[])[0];
    if (first) document.getElementById(`f-${first}`)?.focus();
    return !first;
  }

  async function submit(ev: React.FormEvent) {
    ev.preventDefault();
    if (busy || !validate()) return;
    if (quote && !quote.canCheckout) { setFormError("কার্টের কিছু পণ্য এখন কেনা যাচ্ছে না। কার্টে গিয়ে ঠিক করুন।"); return; }
    setBusy(true); setFormError("");
    const r = await submitOrder({
      customer: { name: f.name, phone: f.phone, district: f.district, upazila: f.upazila, area: f.area, address: f.address, note: f.note },
      items: items.map((i) => ({ productId: i.p, variantId: i.v, quantity: i.q })),
      couponCode: coupon || undefined,
      requestId,
    });
    if (!r.ok) {
      setBusy(false);
      if (r.field && r.field in BLANK) { setErrors({ [r.field]: r.error }); document.getElementById(`f-${r.field}`)?.focus(); } else setFormError(r.error);
      return;
    }
    const { note: _note, ...keep } = f;
    void _note;
    addressStore.set({ ...keep, phone: normalizePhone(f.phone) });
    rememberOrder({ n: r.number, t: r.token, at: new Date().toISOString() });
    router.replace(`/order-success/${r.token}`);
    clearCart();
    setCoupon("");
  }

  const field = (k: keyof Fields, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, required = true) => (
    <div>
      <label htmlFor={`f-${k}`} className="label">{label}{required && <span className="text-sale"> *</span>}</label>
      <input id={`f-${k}`} value={f[k]} onChange={(e) => set(k, e.target.value)} aria-invalid={!!errors[k]} aria-describedby={errors[k] ? `e-${k}` : undefined} className="input" {...props} />
      {errors[k] && <p id={`e-${k}`} role="alert" className="mt-1 text-sm font-medium text-sale">{errors[k]}</p>}
    </div>
  );
  const select = (k: keyof Fields, label: string, children: React.ReactNode, disabled = false) => (
    <div>
      <label htmlFor={`f-${k}`} className="label">{label} <span className="text-sale">*</span></label>
      <select id={`f-${k}`} value={f[k]} disabled={disabled} onChange={(e) => {
        const v = e.target.value;
        setF((p) => ({ ...p, [k]: v, ...(k === "division" ? { district: "", upazila: "" } : k === "district" ? { upazila: "" } : {}) }));
        setErrors((er) => ({ ...er, [k]: undefined }));
      }} aria-invalid={!!errors[k]} className="input disabled:bg-cream disabled:text-muted">{children}</select>
      {errors[k] && <p role="alert" className="mt-1 text-sm font-medium text-sale">{errors[k]}</p>}
    </div>
  );

  return (
    <form onSubmit={submit} noValidate className="mx-auto grid max-w-6xl gap-6 px-4 py-4 lg:grid-cols-[1fr_24rem]">
      <div className="space-y-4">
        <h1 className="text-xl font-bold">চেকআউট</h1>
        <section className="card space-y-4" aria-labelledby="addr">
          <h2 id="addr" className="font-semibold">ডেলিভারি ঠিকানা</h2>
          {field("name", "পুরো নাম", { autoComplete: "name" })}
          {field("phone", "মোবাইল নাম্বার", { type: "tel", inputMode: "tel", autoComplete: "tel", placeholder: "01XXXXXXXXX" })}
          <div className="grid gap-4 sm:grid-cols-2">
            {select("division", "বিভাগ", <><option value="">বেছে নিন</option>{geo.divisions.map((d) => <option key={d.en} value={d.en}>{d.bn}</option>)}</>)}
            {select("district", "জেলা", <><option value="">বেছে নিন</option>{districts.map((d) => <option key={d.en} value={d.en}>{d.bn}</option>)}</>, !f.division)}
          </div>
          {select("upazila", "থানা/উপজেলা", <>
            <option value="">বেছে নিন</option>
            {upazilas.length > 0 && <optgroup label="উপজেলা">{upazilas.map((u) => <option key={u[0]} value={u[0]}>{u[1]}</option>)}</optgroup>}
            {thanas.length > 0 && <optgroup label="থানা (মেট্রোপলিটন)">{thanas.map((u) => <option key={u[0]} value={u[0]}>{u[1]}</option>)}</optgroup>}
          </>, !f.district)}
          {field("area", "এলাকা / গ্রাম / মহল্লা", { autoComplete: "address-level3" }, false)}
          <div>
            <label htmlFor="f-address" className="label">সম্পূর্ণ ঠিকানা <span className="text-sale">*</span></label>
            <textarea id="f-address" rows={3} value={f.address} onChange={(e) => set("address", e.target.value)} placeholder="বাড়ি নং, রোড নং, ল্যান্ডমার্ক" aria-invalid={!!errors.address} autoComplete="street-address" className="input" />
            {errors.address && <p role="alert" className="mt-1 text-sm font-medium text-sale">{errors.address}</p>}
          </div>
          <div>
            <label htmlFor="f-note" className="label">ডেলিভারি নির্দেশনা (ঐচ্ছিক)</label>
            <input id="f-note" value={f.note} onChange={(e) => set("note", e.target.value)} placeholder="যেমন: বিকেলে ডেলিভারি দিন" maxLength={300} className="input" />
          </div>
        </section>

        <section className="card" aria-labelledby="pay">
          <h2 id="pay" className="mb-2 font-semibold">পেমেন্ট পদ্ধতি</h2>
          <p className="flex items-start gap-3 rounded-lg border-2 border-brand bg-mint p-3"><Banknote className="mt-0.5 shrink-0 text-brand" aria-hidden /><span><span className="block font-semibold">ক্যাশ অন ডেলিভারি</span><span className="text-sm text-muted">পণ্য হাতে পেয়ে টাকা দিন</span></span></p>
        </section>
      </div>

      <aside className="space-y-3 lg:sticky lg:top-20 lg:self-start" aria-label="অর্ডারের সারাংশ">
        <section className={`card ${loading ? "opacity-70" : ""}`}>
          <div className="mb-2 flex items-center justify-between"><h2 className="font-semibold">অর্ডারের সারাংশ</h2><Link href="/cart" className="text-sm font-medium text-brand underline">পরিবর্তন</Link></div>
          <ul className="divide-y divide-line text-sm">
            {(quote?.lines ?? []).filter((l) => items.some((i) => i.p === l.productId && i.v === l.variantId)).map((l) => {
              const q = items.find((i) => i.p === l.productId && i.v === l.variantId)?.q ?? l.qty;
              return (<li key={l.productId + l.variantId} className="flex justify-between gap-3 py-2"><span>{l.name} <span className="text-muted">· {l.variant} × {q}</span></span><span className="shrink-0 font-medium">{taka(l.unitPrice * q)}</span></li>);
            })}
          </ul>
          <dl className="mt-2 space-y-1.5 border-t border-line pt-3 text-[15px]">
            <div className="flex justify-between"><dt>পণ্যের মোট মূল্য</dt><dd>{quote ? taka(quote.subtotal) : "…"}</dd></div>
            {quote && quote.couponDiscount > 0 && <div className="flex justify-between font-medium text-sale"><dt>কুপন ছাড় ({quote.couponCode})</dt><dd>- {taka(quote.couponDiscount)}</dd></div>}
            <div className="flex justify-between"><dt>ডেলিভারি চার্জ</dt><dd>{quote?.delivery ? (quote.delivery.free ? "ফ্রি" : taka(quote.delivery.charge)) : <span className="text-sm text-muted">জেলা বেছে নিন</span>}</dd></div>
            {quote?.delivery?.eta && <p className="text-xs text-muted">ডেলিভারি সময়: {quote.delivery.eta}</p>}
            {quote?.deliveryUnavailable && <p role="alert" className="text-sm font-medium text-sale">এই জেলায় এখনো ডেলিভারি চালু হয়নি।</p>}
            <div className="flex items-baseline justify-between border-t border-line pt-3 text-lg font-bold"><dt>সর্বমোট</dt><dd>{quote?.delivery ? taka(quote.total) : quote ? taka(quote.subtotal - quote.couponDiscount) : "…"}</dd></div>
          </dl>
        </section>
        {quote && !quote.canCheckout && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-sale">কার্টের কিছু পণ্য এখন কেনা যাচ্ছে না। <Link href="/cart" className="underline">কার্টে যান</Link></p>}
        {formError && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-sale">{formError}</p>}
        <button className="btn-primary min-h-12 w-full text-base" disabled={busy || loading || !quote || quote.deliveryUnavailable}>{busy ? "অর্ডার হচ্ছে…" : "অর্ডার নিশ্চিত করুন →"}</button>
        <p className="text-center text-xs text-muted">অর্ডার করে আপনি ক্যাশ অন ডেলিভারিতে পণ্য নিতে সম্মত হচ্ছেন।</p>
      </aside>
    </form>
  );
}
