import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { Category, Product } from "@/models";

export const metadata = { title: "Categories" };

export default async function Categories() {
  await requireAdmin("manager");
  await db();
  const [cats, counts] = await Promise.all([
    Category.find().sort({ sortOrder: 1, nameEn: 1 }).lean(),
    Product.aggregate([{ $group: { _id: "$category", n: { $sum: 1 } } }]),
  ]);
  const n = new Map(counts.map((c) => [String(c._id), c.n]));
  return (
    <>
      <div className="mb-4 flex items-center justify-between"><h1 className="text-xl font-bold md:text-2xl">Categories</h1><Link href="/admin/categories/new" className="btn-primary">+ New category</Link></div>
      <div className="card overflow-x-auto p-0">
        <table className="data-table">
          <thead><tr><th>Order</th><th>Name</th><th>Address</th><th>Products</th><th>Status</th><th /></tr></thead>
          <tbody>
            {cats.map((c) => (
              <tr key={String(c._id)}>
                <td>{c.sortOrder}</td><td className="font-medium">{c.nameBn}<br /><span className="text-xs font-normal text-muted">{c.nameEn}</span></td>
                <td className="text-muted">/{c.slug}</td><td>{n.get(String(c._id)) ?? 0}</td>
                <td className="space-x-1">{c.visible ? <span className="badge">Visible</span> : <span className="badge-warn">Hidden</span>}
                  {c.seasonal && (c.inSeason ? <span className="badge">In season</span> : <span className="badge-warn">Off season</span>)}</td>
                <td><Link className="text-brand underline" href={`/admin/categories/${c._id}`}>Edit</Link></td>
              </tr>
            ))}
            {!cats.length && <tr><td colSpan={6} className="py-8 text-center text-muted">No categories yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
