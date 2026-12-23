import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminForm } from "@/components/admin/AdminForm";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { dateTime, taka } from "@/lib/format";
import { NEXT_STATUSES, STATUS_LABEL, type OrderStatus } from "@/lib/order-status";
import { atLeast } from "@/lib/roles";
import { Order } from "@/models";
import { updateOrderStatus } from "../actions";

export const metadata = { title: "Order" };

export default async function OrderPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireAdmin();
  const { id } = await params;
  await db();
  const order = /^[a-f\d]{24}$/i.test(id) ? await Order.findById(id).lean() : null;
  if (!order) notFound();
  const c = order.customer!;
  const options = NEXT_STATUSES[order.status as OrderStatus].filter((s) => s !== "refunded" || atLeast(user.role, "manager"));

  return (
    <>
      <Link href="/admin/orders" className="text-sm text-brand underline">← All orders</Link>
      <div className="mb-4 mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-bold md:text-2xl">{order.number}</h1>
        <span className="badge">{STATUS_LABEL[order.status as OrderStatus]}</span>
        <span className="text-sm text-muted">{dateTime(order.createdAt)}</span>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <section className="card">
          <h2 className="mb-2 font-semibold">Customer</h2>
          <p className="font-medium">{c.name}</p>
          <p><a className="text-brand underline" href={`tel:${c.phone}`}>{c.phone}</a></p>
          <p className="mt-2 text-sm">{[c.address, c.area, c.upazila, c.district, c.division].filter(Boolean).join(", ")}</p>
          {c.note && <p className="mt-2 rounded-lg bg-cream p-2 text-sm">Note: {c.note}</p>}
        </section>
        <section className="card">
          <h2 className="mb-2 font-semibold">Payment & delivery</h2>
          <p className="text-sm">Cash on delivery · <span className="badge">{order.paymentStatus}</span></p>
          <p className="mt-1 text-sm">Zone: {order.deliveryZone}</p>
        </section>
      </div>

      <section className="card mt-4 overflow-x-auto p-0">
        <table className="data-table">
          <thead><tr><th>Item</th><th>Weight</th><th>Price</th><th>Qty</th><th className="text-right">Amount</th></tr></thead>
          <tbody>
            {order.items.map((i, n) => (
              <tr key={n}><td>{i.name}<br /><span className="text-xs text-muted">{i.sku}</span></td><td>{i.variant}</td>
                <td>{taka(i.unitPrice ?? 0)}{i.listPrice !== i.unitPrice && <span className="ml-1 text-xs text-muted line-through">{taka(i.listPrice ?? 0)}</span>}</td>
                <td>{i.quantity}</td><td className="text-right">{taka((i.unitPrice ?? 0) * (i.quantity ?? 0))}</td></tr>
            ))}
          </tbody>
          <tfoot className="text-sm">
            <tr><td colSpan={4} className="px-3 py-1 text-right">Subtotal</td><td className="px-3 py-1 text-right">{taka(order.subtotal ?? 0)}</td></tr>
            {!!order.couponDiscount && <tr><td colSpan={4} className="px-3 py-1 text-right">Coupon {order.couponCode}</td><td className="px-3 py-1 text-right">− {taka(order.couponDiscount)}</td></tr>}
            <tr><td colSpan={4} className="px-3 py-1 text-right">Delivery</td><td className="px-3 py-1 text-right">{taka(order.deliveryCharge ?? 0)}</td></tr>
            <tr className="font-bold"><td colSpan={4} className="px-3 py-2 text-right">Total to collect</td><td className="px-3 py-2 text-right">{taka(order.total ?? 0)}</td></tr>
          </tfoot>
        </table>
      </section>

      {options.length > 0 && (
        <section className="card mt-4">
          <h2 className="mb-3 font-semibold">Update status</h2>
          <div className="flex flex-col gap-3">
            {options.map((s) => (
              <AdminForm key={s} action={updateOrderStatus} submit={`Mark as ${STATUS_LABEL[s]}`} variant={s === "cancelled" || s === "refunded" ? "danger" : "primary"}
                confirm={s === "cancelled" || s === "refunded" ? `Mark this order as ${s}? Stock will be returned if it is cancelled.` : undefined}
                className="flex flex-col gap-2 sm:flex-row sm:items-start">
                <input type="hidden" name="id" value={String(order._id)} /><input type="hidden" name="to" value={s} />
                <input name="note" placeholder="Optional note" className="input sm:max-w-xs" />
              </AdminForm>
            ))}
          </div>
        </section>
      )}

      <section className="card mt-4">
        <h2 className="mb-2 font-semibold">History</h2>
        <ul className="space-y-1 text-sm">
          {order.history.map((h, n) => <li key={n}><b>{STATUS_LABEL[h.status as OrderStatus]}</b> · {dateTime(h.at!)} · {h.by}{h.note ? ` · ${h.note}` : ""}</li>)}
        </ul>
      </section>
    </>
  );
}
