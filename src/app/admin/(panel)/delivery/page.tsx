import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { taka } from "@/lib/format";
import { DeliveryZone } from "@/models";

export const metadata = { title: "Delivery" };

export default async function Delivery() {
  await requireAdmin("manager");
  await db();
  const zones = await DeliveryZone.find().sort({ createdAt: 1 }).lean();
  return (
    <>
      <div className="mb-4 flex items-center justify-between"><h1 className="text-xl font-bold md:text-2xl">Delivery zones</h1><Link href="/admin/delivery/new" className="btn-primary">+ New zone</Link></div>
      <div className="card overflow-x-auto p-0">
        <table className="data-table">
          <thead><tr><th>Zone</th><th>Charge</th><th>Free above</th><th>Covers</th><th>Status</th><th /></tr></thead>
          <tbody>
            {zones.map((z) => (
              <tr key={String(z._id)}>
                <td className="font-medium">{z.name}<br /><span className="text-xs font-normal text-muted">{z.eta}</span></td><td>{taka(z.charge ?? 0)}</td><td>{z.freeAbove ? taka(z.freeAbove) : "—"}</td>
                <td className="max-w-xs text-muted">{z.isDefault && <b className="text-ink">All other districts. </b>}{z.districts.join(", ")}</td>
                <td>{z.active ? <span className="badge">Active</span> : <span className="badge-warn">Off</span>}</td>
                <td><Link className="text-brand underline" href={`/admin/delivery/${z._id}`}>Edit</Link></td>
              </tr>
            ))}
            {!zones.length && <tr><td colSpan={6} className="py-8 text-center text-muted">No zones yet. Customers cannot check out until there is a zone.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
