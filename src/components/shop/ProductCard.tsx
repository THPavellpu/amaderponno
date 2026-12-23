import Link from "next/link";
import type { ProductView } from "@/services/catalog";
import { AddButton } from "./AddButton";
import { Price } from "./Price";
import { ProductImage } from "./ProductImage";

export function ProductCard({ p, priority }: { p: ProductView; priority?: boolean }) {
  const reason = p.offSeason ? "offseason" : p.soldOut ? "soldout" : undefined;
  return (
    <article className="flex flex-col overflow-hidden rounded-card border border-line bg-white">
      <Link href={`/product/${p.slug}`} className="block">
        <div className="relative aspect-square bg-mint">
          <ProductImage src={p.images[0]?.url} alt={p.images[0]?.alt ?? p.nameBn} sizes="(min-width:1024px) 22vw, (min-width:768px) 30vw, 46vw" priority={priority} className={reason ? "opacity-60" : ""} />
          {p.discountPercent > 0 && !reason && <span className="absolute left-2 top-2 rounded-full bg-sale px-2 py-0.5 text-xs font-semibold text-white">{p.discountPercent}% ছাড়</span>}
        </div>
        <div className="px-3 pt-3">
          <h3 className="line-clamp-2 min-h-[2.75rem] text-[15px] font-semibold leading-snug">{p.nameBn}</h3>
          {p.def && <p className="mt-0.5 text-sm text-muted">{p.def.label}{p.variants.length > 1 ? ` · আরও ${p.variants.length - 1}টি অপশন` : ""}</p>}
          {p.def && <div className="mt-1"><Price sale={p.def.sale} list={p.def.price} /></div>}
        </div>
      </Link>
      <div className="mt-auto p-3">{p.def && <AddButton productId={p.id} variantId={p.def.id} stock={p.def.stock} reason={reason} />}</div>
    </article>
  );
}

export function ProductGrid({ products, firstPriority = 0 }: { products: ProductView[]; firstPriority?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-4 lg:grid-cols-4">
      {products.map((p, i) => <ProductCard key={p.id} p={p} priority={i < firstPriority} />)}
    </div>
  );
}
