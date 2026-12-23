import Link from "next/link";
import { dateTime, taka } from "@/lib/format";
import { requireAdmin } from "@/lib/auth";
import { STATUS_LABEL, type OrderStatus } from "@/lib/order-status";
import { dashboardData } from "@/services/dashboard";

export const metadata = { title: "Dashboard" };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const user = await requireAdmin();
  const { denied } = await searchParams;
  const { todayCount, pending, sales, recent, lowCount } = await dashboardData();

  const stat = (label: string, value: string, href?: string) => {
    const body = (<><p className="text-sm text-muted">{label}</p><p className="mt-1 text-2xl font-bold">{value}</p></>);
    return href ? <Link href={href} className="card block hover:bg-mint">{body}</Link> : <div className="card">{body}</div>;
  };

  return (
    <>
      <h1 className="h1">Welcome, {user.name}</h1>
      {denied && <p className="mb-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-sale">Your role does not have access to that page.</p>}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stat("Orders today", String(todayCount), "/admin/orders")}
        {stat("Waiting for confirmation", String(pending), "/admin/orders?status=pending")}
        {stat("Sales, last 30 days", taka(sales))}
        {stat("Low or empty stock", String(lowCount), "/admin/stock?low=1")}
      </div>

      <h2 className="mb-2 mt-8 font-semibold">Latest orders</h2>
      <div className="card overflow-x-auto p-0">
        <table className="data-table">
          <thead><tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th><th>Placed</th></tr></thead>
          <tbody>
            {recent.map((o) => (
              <tr key={String(o._id)}>
                <td><Link className="font-medium text-brand underline" href={`/admin/orders/${o._id}`}>{o.number}</Link></td>
                <td>{o.customer?.name}</td><td>{taka(o.total ?? 0)}</td>
                <td><span className="badge">{STATUS_LABEL[o.status as OrderStatus]}</span></td>
                <td className="whitespace-nowrap">{dateTime(o.createdAt)}</td>
              </tr>
            ))}
            {!recent.length && <tr><td colSpan={5} className="py-6 text-center text-muted">No orders yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
