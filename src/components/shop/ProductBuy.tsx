"use client";

import { ShoppingCart } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { VariantView } from "@/services/catalog";
import { Price } from "./Price";
import { QtyStepper } from "./QtyStepper";
import { addToCart, ensureInCart } from "./cart-store";

export function ProductBuy({ productId, variants, defaultId, offSeason }: { productId: string; variants: VariantView[]; defaultId: string; offSeason: boolean }) {
  const router = useRouter();
  const [vid, setVid] = useState(defaultId);
  const [qty, setQty] = useState(1);
  const v = variants.find((x) => x.id === vid) ?? variants[0];
  const max = Math.max(1, Math.min(v.stock, 50));
  const q = Math.min(qty, max);
  const blocked = offSeason ? "মৌসুম শেষ" : !v.available ? "স্টক শেষ" : null;

  return (
    <div>
      <Price sale={v.sale} list={v.price} size="lg" />
      <p className="mt-1 text-sm font-medium" aria-live="polite">
        {offSeason ? <span className="text-muted">এখন মৌসুমের বাইরে, অর্ডার নেওয়া বন্ধ আছে</span> : !v.available ? <span className="text-sale">স্টক শেষ</span> : v.low ? <span className="text-sale">মাত্র {v.stock}টি আছে</span> : <span className="text-brand">স্টকে আছে</span>}
      </p>

      <fieldset className="mt-4">
        <legend className="mb-2 text-sm font-semibold">পরিমাণ বা ওজন বেছে নিন</legend>
        <div role="radiogroup" className="flex flex-wrap gap-2">
          {variants.map((x) => (
            <button key={x.id} type="button" role="radio" aria-checked={x.id === vid} onClick={() => setVid(x.id)}
              className={`min-h-12 rounded-lg border-2 px-4 py-1.5 text-left ${x.id === vid ? "border-brand bg-mint" : "border-line bg-white"} ${!x.available ? "opacity-60" : ""}`}>
              <span className="block text-sm font-semibold">{x.label}</span>
              <span className="block text-xs text-muted">{x.available ? `৳${x.sale}` : "স্টক শেষ"}</span>
            </button>
          ))}
        </div>
      </fieldset>

      <div className="mt-4 flex items-center gap-3">
        <span className="text-sm font-semibold">সংখ্যা</span>
        <QtyStepper value={q} onChange={setQty} max={max} />
      </div>

      {/* Fixed to the bottom of the screen on phones so it is always in reach. */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:static md:z-auto md:mt-5 md:border-0 md:p-0">
        {blocked ? (
          <p className="flex min-h-12 items-center justify-center rounded-lg bg-line/60 font-semibold text-muted">{blocked}</p>
        ) : (
          <div className="mx-auto flex max-w-6xl gap-2 md:max-w-none">
            <button type="button" className="btn-outline min-h-12 flex-1" onClick={() => addToCart(productId, v.id, q, v.stock)}><ShoppingCart size={18} aria-hidden /> কার্টে যোগ করুন</button>
            <button type="button" className="btn-primary min-h-12 flex-1" onClick={() => { ensureInCart(productId, v.id, q); router.push("/checkout"); }}>এখনই কিনুন</button>
          </div>
        )}
      </div>
    </div>
  );
}
