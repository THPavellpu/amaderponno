"use client";

import Image from "next/image";
import { useState } from "react";
import { ProductImage } from "./ProductImage";

export function Gallery({ images, name, badge }: { images: { url: string; alt: string }[]; name: string; badge?: string }) {
  const [i, setI] = useState(0);
  const current = images[i];
  return (
    <div>
      <div className="relative aspect-square overflow-hidden rounded-card bg-mint">
        <ProductImage src={current?.url} alt={current?.alt ?? name} sizes="(min-width:768px) 45vw, 100vw" priority />
        {badge && <span className="absolute left-3 top-3 rounded-full bg-sale px-3 py-1 text-sm font-semibold text-white">{badge}</span>}
      </div>
      {images.length > 1 && (
        <ul className="no-scrollbar mt-3 flex gap-2 overflow-x-auto" aria-label="আরও ছবি">
          {images.map((img, n) => (
            <li key={img.url}>
              <button type="button" onClick={() => setI(n)} aria-label={`ছবি ${n + 1}`} aria-current={n === i} className={`relative block size-16 overflow-hidden rounded-lg border-2 ${n === i ? "border-brand" : "border-transparent"}`}>
                <Image src={img.url} alt="" fill sizes="64px" className="object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
