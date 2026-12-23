import type { Metadata } from "next";
import { Banknote, Truck } from "lucide-react";
import { notFound, permanentRedirect } from "next/navigation";
import { Breadcrumb } from "@/components/shop/Breadcrumb";
import { Gallery } from "@/components/shop/Gallery";
import { JsonLd } from "@/components/shop/JsonLd";
import { ProductGrid } from "@/components/shop/ProductCard";
import { ProductBuy } from "@/components/shop/ProductBuy";
import { taka } from "@/lib/format";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { getProductPage, getSiteInfo } from "@/services/catalog";

type Props = { params: Promise<{ slug: string }> };
const absolute = (u: string) => (u.startsWith("/") ? SITE_URL + u : u);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const data = await getProductPage(slug);
  if (!data || "redirect" in data) return {};
  const { product: p } = data;
  const from = p.def ? ` ${taka(p.def.sale)} টাকা থেকে।` : "";
  const description = p.seoDescription || `${p.nameBn} —${from} ${p.categoryName}। ক্যাশ অন ডেলিভারিতে অর্ডার করুন।`;
  return {
    title: p.seoTitle || p.nameBn,
    description,
    alternates: { canonical: `/product/${p.slug}` },
    robots: p.noindex ? { index: false, follow: true } : undefined,
    openGraph: { type: "website", title: p.seoTitle || p.nameBn, description, url: `/product/${p.slug}`, ...(p.images[0] ? { images: [{ url: absolute(p.images[0].url) }] } : {}) },
  };
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const [data, site] = await Promise.all([getProductPage(slug), getSiteInfo()]);
  if (!data) notFound();
  if ("redirect" in data) permanentRedirect(`/product/${data.redirect}`);
  const { product: p, related } = data;

  const facts = [["উপাদান", p.ingredients], ["কোথা থেকে আসে", p.origin], ["কীভাবে তৈরি", p.production], ["সংরক্ষণের নিয়ম", p.storage], ["মেয়াদ", p.shelfLife]].filter(([, v]) => v);
  const url = `${SITE_URL}/product/${p.slug}`;

  return (
    <div className="mx-auto max-w-6xl px-4 py-4 pb-28 md:pb-4">
      <Breadcrumb trail={[{ name: p.categoryName, href: `/category/${p.categorySlug}` }, { name: p.nameBn }]} />
      <div className="grid gap-6 md:grid-cols-2 md:gap-10">
        <Gallery images={p.images} name={p.nameBn} badge={p.discountPercent > 0 && !p.offSeason && !p.soldOut ? `${p.discountPercent}% ছাড়` : undefined} />
        <div>
          <h1 className="text-xl font-bold leading-snug md:text-2xl">{p.nameBn}</h1>
          {p.nameEn && <p className="text-sm text-muted">{p.nameEn}</p>}
          <div className="mt-3">
            {p.def && <ProductBuy productId={p.id} variants={p.variants} defaultId={p.def.id} offSeason={p.offSeason} />}
          </div>
          <ul className="mt-5 space-y-2 rounded-card border border-line bg-white p-3 text-sm">
            <li className="flex gap-2"><Banknote size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden /> ক্যাশ অন ডেলিভারি: পণ্য হাতে পেয়ে টাকা দিন</li>
            {site.zones.length > 0 && (
              <li className="flex gap-2"><Truck size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden />
                <span>ডেলিভারি চার্জ: {site.zones.map((z) => `${z.isDefault && !z.districts.length ? "সারা দেশে" : z.name} ${taka(z.charge)}`).join(", ")}</span></li>
            )}
          </ul>
        </div>
      </div>

      {(p.descriptionBn || facts.length > 0) && (
        <section className="mt-8 max-w-3xl">
          <h2 className="mb-2 text-lg font-bold">পণ্যের বিবরণ</h2>
          {p.descriptionBn && <p className="whitespace-pre-line leading-relaxed">{p.descriptionBn}</p>}
          {facts.length > 0 && (
            <dl className="mt-4 divide-y divide-line rounded-card border border-line bg-white">
              {facts.map(([k, v]) => (<div key={k} className="grid gap-1 p-3 sm:grid-cols-[10rem_1fr]"><dt className="text-sm font-semibold text-muted">{k}</dt><dd className="whitespace-pre-line">{v}</dd></div>))}
            </dl>
          )}
        </section>
      )}

      {related.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-3 text-lg font-bold">এই ক্যাটাগরির আরও পণ্য</h2>
          <ProductGrid products={related.slice(0, 4)} />
        </section>
      )}

      <JsonLd data={{
        "@context": "https://schema.org", "@type": "Product", name: p.nameBn, url,
        ...(p.nameEn ? { alternateName: p.nameEn } : {}),
        ...(p.images.length ? { image: p.images.map((i) => absolute(i.url)) } : {}),
        ...(p.descriptionBn ? { description: p.descriptionBn.slice(0, 500) } : {}),
        category: p.categoryName, brand: { "@type": "Brand", name: SITE_NAME },
        offers: p.variants.map((v) => ({ "@type": "Offer", name: v.label, url, price: v.sale, priceCurrency: "BDT", availability: v.available && !p.offSeason ? "https://schema.org/InStock" : "https://schema.org/OutOfStock", itemCondition: "https://schema.org/NewCondition" })),
      }} />
    </div>
  );
}
