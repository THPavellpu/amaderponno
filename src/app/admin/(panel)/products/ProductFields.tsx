"use client";

import { useState } from "react";
import { ImageInput } from "@/components/admin/ImageInput";

export type VariantValue = { _id?: string; label: string; sku: string; price: number; stock: number; lowStockAt: number; active: boolean };
export type ImageValue = { url: string; alt: string };

export function VariantsEditor({ initial }: { initial: VariantValue[] }) {
  const [rows, setRows] = useState<VariantValue[]>(initial.length ? initial : [{ label: "", sku: "", price: 0, stock: 0, lowStockAt: 5, active: true }]);
  const set = (i: number, patch: Partial<VariantValue>) => setRows((r) => r.map((x, n) => (n === i ? { ...x, ...patch } : x)));
  const n = (v: string) => (v === "" ? 0 : Number(v));
  return (
    <div>
      <input type="hidden" name="variants" value={JSON.stringify(rows)} />
      <div className="space-y-3">
        {rows.map((r, i) => (
          <div key={r._id ?? i} className="grid grid-cols-2 gap-3 rounded-lg border border-line p-3 md:grid-cols-6">
            <div><label className="label">Weight *</label><input value={r.label} onChange={(e) => set(i, { label: e.target.value })} placeholder="500 g" className="input" /></div>
            <div><label className="label">SKU *</label><input value={r.sku} onChange={(e) => set(i, { sku: e.target.value })} placeholder="PATALI-500" className="input uppercase" /></div>
            <div><label className="label">Price (৳) *</label><input type="number" min={1} value={r.price || ""} onChange={(e) => set(i, { price: n(e.target.value) })} className="input" /></div>
            <div><label className="label">{r._id ? "In stock" : "Opening stock"}</label>
              {r._id ? <p className="flex min-h-11 items-center text-sm">{r.stock} <span className="ml-2 text-xs text-muted">(change in Stock)</span></p>
                : <input type="number" min={0} value={r.stock || ""} onChange={(e) => set(i, { stock: n(e.target.value) })} className="input" />}</div>
            <div><label className="label">Low at</label><input type="number" min={0} value={r.lowStockAt} onChange={(e) => set(i, { lowStockAt: n(e.target.value) })} className="input" /></div>
            <div className="flex items-end justify-between gap-2">
              <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={r.active} onChange={(e) => set(i, { active: e.target.checked })} className="size-5 accent-brand" /> Active</label>
              {!r._id && rows.length > 1 && <button type="button" className="min-h-11 px-2 text-sm text-sale" onClick={() => setRows((x) => x.filter((_, k) => k !== i))}>Remove</button>}
            </div>
          </div>
        ))}
      </div>
      <button type="button" className="btn-outline mt-3" onClick={() => setRows((r) => [...r, { label: "", sku: "", price: 0, stock: 0, lowStockAt: 5, active: true }])}>+ Add weight option</button>
    </div>
  );
}

export function ImagesEditor({ initial }: { initial: ImageValue[] }) {
  const [images, setImages] = useState(initial);
  return (
    <div>
      <input type="hidden" name="images" value={JSON.stringify(images)} />
      {images.length > 0 && (
        <ul className="mb-3 grid gap-3 sm:grid-cols-2">
          {images.map((img, i) => (
            <li key={img.url} className="flex gap-3 rounded-lg border border-line p-2">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt="" className="size-20 rounded-md object-cover" />
              <div className="min-w-0 flex-1">
                <input value={img.alt} onChange={(e) => setImages((l) => l.map((x, n) => (n === i ? { ...x, alt: e.target.value } : x)))} placeholder="Describe the photo (alt text)" aria-label="Alt text" className="input" />
                <div className="mt-1 flex gap-3 text-sm">
                  {i > 0 && <button type="button" className="min-h-9 text-brand" onClick={() => setImages((l) => { const c = [...l]; [c[i - 1], c[i]] = [c[i], c[i - 1]]; return c; })}>Move first</button>}
                  <button type="button" className="min-h-9 text-sale" onClick={() => setImages((l) => l.filter((_, n) => n !== i))}>Remove</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <ImageInput name="newImages" multiple />
      <p className="mt-1 text-xs text-muted">JPG, PNG or WebP, 8 photos in total. Large photos are shrunk automatically. The first photo is the main one.</p>
    </div>
  );
}
