"use client";

import { PackageSearch } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { lookupOrder } from "@/app/(shop)/actions";
import { bnDateTime } from "@/lib/bn";
import { useSavedOrders } from "./cart-store";

export function TrackView() {
  const saved = useSavedOrders();
  const [number, setNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  return (
    <div className="mx-auto max-w-xl px-4 py-5">
      <h1 className="text-xl font-bold">আমার অর্ডার</h1>
      {saved.length > 0 && (
        <section className="mt-4" aria-label="এই ফোনের অর্ডার">
          <h2 className="mb-2 text-sm font-semibold text-muted">এই ফোন থেকে করা অর্ডার</h2>
          <ul className="space-y-2">
            {saved.map((o) => (
              <li key={o.n}><Link href={`/order-tracking/${o.t}`} className="card flex min-h-14 items-center justify-between hover:bg-mint"><span><b>{o.n}</b><span className="block text-sm text-muted">{bnDateTime(o.at)}</span></span><span className="text-brand">দেখুন →</span></Link></li>
            ))}
          </ul>
        </section>
      )}
      <section className="card mt-5">
        <h2 className="mb-1 flex items-center gap-2 font-semibold"><PackageSearch size={20} className="text-brand" aria-hidden /> অর্ডার খুঁজুন</h2>
        <p className="mb-3 text-sm text-muted">অর্ডার নম্বর ও অর্ডারের সময় দেওয়া মোবাইল নাম্বার লিখুন।</p>
        <form className="space-y-3" onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true); setError("");
          const r = await lookupOrder({ number, phone });
          if (r?.error) { setError(r.error); setBusy(false); }
        }}>
          <div><label htmlFor="t-number" className="label">অর্ডার নম্বর</label><input id="t-number" value={number} onChange={(e) => setNumber(e.target.value)} placeholder="AP-20261222-0001" autoCapitalize="characters" autoComplete="off" required className="input uppercase" /></div>
          <div><label htmlFor="t-phone" className="label">মোবাইল নাম্বার</label><input id="t-phone" value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" inputMode="tel" placeholder="01XXXXXXXXX" required className="input" /></div>
          {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm font-medium text-sale">{error}</p>}
          <button className="btn-primary min-h-12 w-full" disabled={busy}>{busy ? "খোঁজা হচ্ছে…" : "অর্ডার দেখুন"}</button>
        </form>
      </section>
    </div>
  );
}
