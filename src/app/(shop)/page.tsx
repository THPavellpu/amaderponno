import type { Metadata } from "next";
import Link from "next/link";
import { CategoryIcons } from "@/components/shop/CategoryIcons";
import { JsonLd } from "@/components/shop/JsonLd";
import { ProductGrid } from "@/components/shop/ProductCard";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import { getHome, getSiteInfo } from "@/services/catalog";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default async function Home() {
  const [{ categories, featured, latest, total }, site] = await Promise.all([getHome(), getSiteInfo()]);
  return (
    <div className="mx-auto max-w-6xl px-4">
      {categories.length > 0 && <section aria-label="ক্যাটাগরি" className="py-4"><CategoryIcons categories={categories} /></section>}

      {featured.length > 0 && (
        <section className="py-3">
          <h2 className="mb-3 text-lg font-bold">আজকের বিশেষ</h2>
          <ProductGrid products={featured} firstPriority={2} />
        </section>
      )}

      {latest.length > 0 && (
        <section className="py-3">
          <h2 className="mb-3 text-lg font-bold">{featured.length ? "আরও পণ্য" : "আমাদের পণ্য"}</h2>
          <ProductGrid products={latest} firstPriority={featured.length ? 0 : 2} />
          {total > featured.length + latest.length && <p className="mt-4 text-center"><Link href="/categories" className="btn-outline">সব ক্যাটাগরি দেখুন</Link></p>}
        </section>
      )}

      {total === 0 && <p className="card my-8 text-center text-muted">পণ্য শীঘ্রই যোগ করা হবে। একটু পরে আবার দেখুন।</p>}

      <JsonLd data={{
        "@context": "https://schema.org", "@graph": [
          { "@type": "Organization", name: SITE_NAME, url: SITE_URL, logo: `${SITE_URL}/brand/og.png`, ...(site.facebook || site.youtube ? { sameAs: [site.facebook, site.youtube].filter(Boolean) } : {}), ...(site.phone ? { contactPoint: { "@type": "ContactPoint", telephone: site.phone, contactType: "customer service" } } : {}) },
          { "@type": "WebSite", name: SITE_NAME, url: SITE_URL, inLanguage: "bn", potentialAction: { "@type": "SearchAction", target: `${SITE_URL}/search?q={search_term_string}`, "query-input": "required name=search_term_string" } },
        ],
      }} />
    </div>
  );
}
