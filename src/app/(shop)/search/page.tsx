import type { Metadata } from "next";
import Link from "next/link";
import { Pagination } from "@/components/shop/Pagination";
import { ProductGrid } from "@/components/shop/ProductCard";
import { SearchBar } from "@/components/shop/SearchBar";
import { getCategories, searchProducts } from "@/services/catalog";

export const metadata: Metadata = { title: "পণ্য খুঁজুন", robots: { index: false, follow: true } }; // search result pages are not for Google

export default async function Search({ searchParams }: { searchParams: Promise<{ q?: string; page?: string }> }) {
  const sp = await searchParams;
  const q = (sp.q ?? "").trim().slice(0, 60);
  const [result, categories] = await Promise.all([q ? searchProducts(q, Math.max(1, Number(sp.page) || 1)) : null, getCategories()]);
  return (
    <div className="mx-auto max-w-6xl px-4 py-4">
      <h1 className="mb-3 text-xl font-bold">পণ্য খুঁজুন</h1>
      <div className="max-w-xl"><SearchBar defaultValue={q} /></div>
      {result && result.total > 0 && (
        <>
          <p className="mb-3 mt-4 text-sm text-muted">“{q}” এর জন্য {result.total}টি পণ্য পাওয়া গেছে</p>
          <ProductGrid products={result.products} />
          <Pagination page={result.page} pages={result.pages} href={(p) => `/search?q=${encodeURIComponent(q)}${p > 1 ? `&page=${p}` : ""}`} />
        </>
      )}
      {(!result || result.total === 0) && (
        <div className="mt-6">
          {q && <p className="mb-4 font-medium">“{q}” নামে কোনো পণ্য পাওয়া যায়নি। অন্য নামে খুঁজুন, অথবা ক্যাটাগরি দেখুন:</p>}
          <ul className="flex flex-wrap gap-2">
            {categories.map((c) => (<li key={c.id}><Link href={`/category/${c.slug}`} className="flex min-h-11 items-center rounded-full border border-line bg-white px-4 text-sm font-medium hover:bg-mint">{c.nameBn}</Link></li>))}
          </ul>
        </div>
      )}
    </div>
  );
}
