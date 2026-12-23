import Image from "next/image";
import Link from "next/link";
import { Pager } from "@/components/admin/Pager";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { taka } from "@/lib/format";
import { Category, Product } from "@/models";

export const metadata = { title: "Products" };
const PER_PAGE = 20;

export default async function Products({ searchParams }: { searchParams: Promise<{ q?: string; category?: string; status?: string; page?: string }> }) {
  await requireAdmin("manager");
  const { q = "", category = "", status = "", page: p } = await searchParams;
  await db();
  const filter: Record<string, unknown> = {};
  if (/^[a-f\d]{24}$/i.test(category)) filter.category = category;
  if (status === "draft" || status === "published") filter.status = status;
  if (q.trim()) { const rx = { $regex: q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" }; filter.$or = [{ nameBn: rx }, { nameEn: rx }, { "variants.sku": rx }]; }
  const page = Math.max(1, Number(p) || 1);
  const [products, total, cats] = await Promise.all([
    Product.find(filter).sort({ createdAt: -1 }).skip((page - 1) * PER_PAGE).limit(PER_PAGE).lean(),
    Product.countDocuments(filter), Category.find().sort({ sortOrder: 1 }).lean(),
  ]);
  const catName = new Map(cats.map((c) => [String(c._id), c.nameBn]));

  return (
    <>
      <div className="mb-4 flex items-center justify-between"><h1 className="text-xl font-bold md:text-2xl">Products</h1><Link href="/admin/products/new" className="btn-primary">+ New product</Link></div>
      <form action="/admin/products" className="mb-4 flex flex-col gap-2 sm:flex-row">
        <input name="q" defaultValue={q} placeholder="Search name or SKU" className="input sm:max-w-xs" />
        <select name="category" defaultValue={category} className="input sm:w-48"><option value="">All categories</option>{cats.map((c) => <option key={String(c._id)} value={String(c._id)}>{c.nameBn}</option>)}</select>
        <select name="status" defaultValue={status} className="input sm:w-40"><option value="">Any status</option><option value="published">Published</option><option value="draft">Draft</option></select>
        <button className="btn-primary">Filter</button>
      </form>
      <div className="card overflow-x-auto p-0">
        <table className="data-table">
          <thead><tr><th /><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th /></tr></thead>
          <tbody>
            {products.map((pr) => {
              const active = pr.variants.filter((v) => v.active);
              const prices = active.map((v) => v.price ?? 0);
              const stock = pr.variants.reduce((s, v) => s + (v.stock ?? 0), 0);
              return (
                <tr key={String(pr._id)}>
                  <td className="w-14">{pr.images[0]?.url ? <Image src={pr.images[0].url} alt="" width={48} height={48} unoptimized className="size-12 rounded-md object-cover" /> : <div className="size-12 rounded-md bg-mint" />}</td>
                  <td className="font-medium">{pr.nameBn}<br /><span className="text-xs font-normal text-muted">{pr.nameEn}</span></td>
                  <td>{catName.get(String(pr.category)) ?? "—"}</td>
                  <td className="whitespace-nowrap">{prices.length ? (Math.min(...prices) === Math.max(...prices) ? taka(prices[0]) : `${taka(Math.min(...prices))} – ${taka(Math.max(...prices))}`) : "—"}
                    {pr.discount?.type !== "none" && <span className="badge ml-1">sale</span>}</td>
                  <td>{stock === 0 ? <span className="badge-warn">Sold out</span> : stock}</td>
                  <td>{pr.status === "published" ? <span className="badge">Published</span> : <span className="badge-warn">Draft</span>}</td>
                  <td><Link className="text-brand underline" href={`/admin/products/${pr._id}`}>Edit</Link></td>
                </tr>
              );
            })}
            {!products.length && <tr><td colSpan={7} className="py-8 text-center text-muted">No products found.</td></tr>}
          </tbody>
        </table>
      </div>
      <Pager page={page} pages={Math.ceil(total / PER_PAGE)} path="/admin/products" params={{ q, category, status }} />
    </>
  );
}
