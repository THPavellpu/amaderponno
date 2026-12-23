import { AdminForm } from "@/components/admin/AdminForm";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { dateTime } from "@/lib/format";
import { InventoryMovement } from "@/models";
import { stockRows } from "@/services/stock-report";
import { adjustStockAction } from "./actions";

export const metadata = { title: "Stock" };

export default async function StockPage({ searchParams }: { searchParams: Promise<{ q?: string; low?: string }> }) {
  await requireAdmin();
  const { q = "", low } = await searchParams;
  const rows = await stockRows({ q, lowOnly: low === "1" });
  await db();
  const moves = await InventoryMovement.find().sort({ createdAt: -1 }).limit(20).lean();

  return (
    <>
      <h1 className="h1">Stock</h1>
      <form action="/admin/stock" className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center">
        <input name="q" defaultValue={q} placeholder="Search product or SKU" className="input sm:max-w-xs" />
        <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="low" value="1" defaultChecked={low === "1"} className="size-5" /> Only low / empty</label>
        <button className="btn-primary">Filter</button>
      </form>

      <div className="space-y-3">
        {rows.map((r) => (
          <div key={r.variantId} className="card flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <p className="font-medium">{r.name} <span className="text-muted">· {r.label}</span></p>
              <p className="text-xs text-muted">{r.sku}{!r.active && " · hidden"}</p>
              <p className="mt-1 text-lg font-bold">{r.stock} <span className="text-sm font-normal text-muted">in stock</span>{" "}
                {r.stock === 0 ? <span className="badge-warn">Sold out</span> : r.stock <= r.lowStockAt ? <span className="badge-warn">Low</span> : null}</p>
            </div>
            <AdminForm action={adjustStockAction} submit="Update" className="flex flex-col gap-2 sm:flex-row sm:items-center" resetOnSuccess>
              <input type="hidden" name="productId" value={r.productId} /><input type="hidden" name="variantId" value={r.variantId} />
              <input name="change" type="number" step={1} required placeholder="+10 or −3" aria-label="Change" className="input sm:w-32" />
              <select name="reason" className="input sm:w-44" aria-label="Reason">
                <option>Restock</option><option>Damaged / wasted</option><option>Sold offline</option><option>Correction</option>
              </select>
            </AdminForm>
          </div>
        ))}
        {!rows.length && <p className="card text-center text-muted">Nothing to show.</p>}
      </div>

      <h2 className="mb-2 mt-8 font-semibold">Recent stock changes</h2>
      <div className="card overflow-x-auto p-0">
        <table className="data-table">
          <thead><tr><th>When</th><th>Item</th><th>Change</th><th>Now</th><th>Reason</th><th>By</th></tr></thead>
          <tbody>
            {moves.map((m) => (
              <tr key={String(m._id)}><td className="whitespace-nowrap">{dateTime(m.createdAt)}</td><td>{m.label}</td>
                <td className={m.change > 0 ? "text-brand" : "text-sale"}>{m.change > 0 ? "+" : ""}{m.change}</td><td>{m.after}</td><td>{m.reason}</td><td>{m.by}</td></tr>
            ))}
            {!moves.length && <tr><td colSpan={6} className="py-6 text-center text-muted">No changes yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
