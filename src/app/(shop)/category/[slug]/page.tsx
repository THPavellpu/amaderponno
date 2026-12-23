import type { Metadata } from "next";
import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { Breadcrumb } from "@/components/shop/Breadcrumb";
import { Pagination } from "@/components/shop/Pagination";
import { ProductGrid } from "@/components/shop/ProductCard";
import { type SortKey, getCategoryPage } from "@/services/catalog";

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ sort?: string; page?: string }> };
const SORTS: { key: SortKey; label: string }[] = [{ key: "new", label: "নতুন" }, { key: "price-asc", label: "দাম: কম থেকে বেশি" }, { key: "price-desc", label: "দাম: বেশি থেকে কম" }];
const parse = (sp: { sort?: string; page?: string }) => ({ sort: (SORTS.some((s) => s.key === sp.sort) ? sp.sort : "new") as SortKey, page: Math.max(1, Number(sp.page) || 1) });

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { slug } = await params;
  const { sort, page } = parse(await searchParams);
  const data = await getCategoryPage(slug, sort, page);
  if (!data || "redirect" in data) return {};
  const { category: c } = data;
  const canonical = `/category/${c.slug}${data.page > 1 ? `?page=${data.page}` : ""}`;
  return {
    title: c.seoTitle || `${c.nameBn} কিনুন অনলাইনে`,
    description: c.seoDescription || c.introBn.slice(0, 160) || `${c.nameBn} — আমাদের পণ্যে ${c.count}টি পণ্য। ক্যাশ অন ডেলিভারিতে অর্ডার করুন।`,
    alternates: { canonical },
    robots: c.noindex || sort !== "new" ? { index: false, follow: true } : undefined, // sorted copies of the same list should not compete in Google
  };
}

export default async function CategoryPage({ params, searchParams }: Props) {
  const { slug } = await params;
  const { sort, page } = parse(await searchParams);
  const data = await getCategoryPage(slug, sort, page);
  if (!data) notFound();
  if ("redirect" in data) permanentRedirect(`/category/${data.redirect}`);
  const { category: c, products } = data;
  const href = (p: number) => `/category/${c.slug}?${new URLSearchParams({ ...(sort !== "new" ? { sort } : {}), ...(p > 1 ? { page: String(p) } : {}) })}`.replace(/\?$/, "");

  return (
    <div className="mx-auto max-w-6xl px-4 py-4">
      <Breadcrumb trail={[{ name: c.nameBn }]} />
      <h1 className="text-xl font-bold md:text-2xl">{c.nameBn}</h1>
      {c.introBn && <p className="mt-2 max-w-3xl whitespace-pre-line text-[15px] leading-relaxed text-muted">{c.introBn}</p>}
      {c.seasonal && !c.inSeason && <p className="mt-3 rounded-lg bg-mint px-3 py-2 text-sm font-medium text-brand-dark">এই ক্যাটাগরি এখন মৌসুমের বাইরে। নতুন মৌসুমে আবার অর্ডার নেওয়া হবে।</p>}

      {data.total > 1 && (
        <div className="no-scrollbar -mx-4 mt-4 flex items-center gap-2 overflow-x-auto px-4 text-sm" aria-label="সাজান">
          <span className="shrink-0 text-muted">সাজান:</span>
          {SORTS.map((s) => (
            <Link key={s.key} href={s.key === "new" ? `/category/${c.slug}` : `/category/${c.slug}?sort=${s.key}`} aria-current={sort === s.key ? "true" : undefined}
              className={`flex min-h-10 shrink-0 items-center rounded-full border px-4 font-medium ${sort === s.key ? "border-brand bg-brand text-white" : "border-line bg-white"}`}>{s.label}</Link>
          ))}
        </div>
      )}

      <div className="mt-4">
        {products.length ? <ProductGrid products={products} firstPriority={2} /> : <p className="card text-center text-muted">এই ক্যাটাগরিতে এখনো কোনো পণ্য নেই।</p>}
      </div>
      <Pagination page={data.page} pages={data.pages} href={href} />
    </div>
  );
}
