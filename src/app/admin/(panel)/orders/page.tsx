import Link from "next/link";
import { Pager } from "@/components/admin/Pager";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { dateTime, taka } from "@/lib/format";
import { ORDER_STATUSES, STATUS_LABEL, type OrderStatus } from "@/lib/order-status";
import { Order } from "@/models";

export const metadata = { title: "Orders" };
const PER_PAGE = 20;

export default async function Orders({ searchParams }: { searchParams: Promise<{ status?: string; q?: string; page?: string }> }) {
  await requireAdmin();
  const { status, q = "", page: p } = await searchParams;
  await db();
  const filter: Record<string, unknown> = {};
  if (status && (ORDER_STATUSES as readonly string[]).includes(status)) filter.status = status;
  if (q.trim()) {
    const rx = { $regex: q.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    filter.$or = [{ number: rx }, { "customer.phone": rx }, { "customer.name": rx }];
  }
  const page = Math.max(1, Number(p) || 1);
  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip((page - 1) * PER_PAGE).limit(PER_PAGE).lean(),
    Order.countDocuments(filter),
  ]);

  return (
    <>
      <h1 className="h1">Orders</h1>
      <form className="mb-4 flex flex-col gap-2 sm:flex-row" action="/admin/orders">
        <input name="q" defaultValue={q} placeholder="Order number, name or phone" className="input sm:max-w-xs" />
        <select name="status" defaultValue={status ?? ""} className="input sm:w-48">
          <option value="">All statuses</option>
          {ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
        </select>
        <button className="btn-primary">Search</button>
      </form>
      <div className="card overflow-x-auto p-0">
        <table className="data-table">
          <thead><tr><th>Order</th><th>Customer</th><th>District</th><th>Total</th><th>Status</th><th>Placed</th></tr></thead>
          <tbody>
            {orders.map((o) => (
              <tr key={String(o._id)}>
                <td><Link className="font-medium text-brand underline" href={`/admin/orders/${o._id}`}>{o.number}</Link></td>
                <td>{o.customer?.name}<br /><span className="text-muted">{o.customer?.phone}</span></td>
                <td>{o.customer?.district}</td><td>{taka(o.total ?? 0)}</td>
                <td><span className="badge">{STATUS_LABEL[o.status as OrderStatus]}</span></td>
                <td className="whitespace-nowrap">{dateTime(o.createdAt)}</td>
              </tr>
            ))}
            {!orders.length && <tr><td colSpan={6} className="py-8 text-center text-muted">No orders found.</td></tr>}
          </tbody>
        </table>
      </div>
      <Pager page={page} pages={Math.ceil(total / PER_PAGE)} path="/admin/orders" params={{ q, status }} />
    </>
  );
}
