import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { dateTime, taka } from "@/lib/format";
import { isLive } from "@/lib/pricing";
import { Coupon } from "@/models";

export const metadata = { title: "Discounts & coupons" };

export default async function Coupons() {
  await requireAdmin("manager");
  await db();
  const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
  return (
    <>
      <div className="mb-2 flex items-center justify-between"><h1 className="text-xl font-bold md:text-2xl">Discounts & coupons</h1><Link href="/admin/coupons/new" className="btn-primary">+ New coupon</Link></div>
      <p className="mb-4 text-sm text-muted">Discounts on a single product are set on the product page. Coupon codes are managed here.</p>
      <div className="card overflow-x-auto p-0">
        <table className="data-table">
          <thead><tr><th>Code</th><th>Discount</th><th>Min order</th><th>Used</th><th>Valid until</th><th>Status</th><th /></tr></thead>
          <tbody>
            {coupons.map((c) => (
              <tr key={String(c._id)}>
                <td className="font-semibold">{c.code}</td><td>{c.type === "percent" ? `${c.value}%` : taka(c.value ?? 0)}{c.maxDiscount ? ` (max ${taka(c.maxDiscount)})` : ""}</td>
                <td>{c.minOrder ? taka(c.minOrder) : "—"}</td><td>{c.usedCount}{c.usageLimit ? ` / ${c.usageLimit}` : ""}</td>
                <td className="whitespace-nowrap">{c.endsAt ? dateTime(c.endsAt) : "No end"}</td>
                <td>{c.active && isLive(c) ? <span className="badge">Live</span> : <span className="badge-warn">{c.active ? "Not live" : "Off"}</span>}</td>
                <td><Link className="text-brand underline" href={`/admin/coupons/${c._id}`}>Edit</Link></td>
              </tr>
            ))}
            {!coupons.length && <tr><td colSpan={7} className="py-8 text-center text-muted">No coupons yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
