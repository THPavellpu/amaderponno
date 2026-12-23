import { db } from "@/lib/db";
import { dateInput, dhakaStart } from "@/lib/format";
import { Order } from "@/models";
import { stockRows } from "./stock-report";

export async function dashboardData() {
  await db();
  const today = dhakaStart(dateInput(new Date()));
  const since = new Date(Date.now() - 30 * 86400_000);
  const [todayCount, pending, revenue, recent, low] = await Promise.all([
    Order.countDocuments({ createdAt: { $gte: today } }),
    Order.countDocuments({ status: "pending" }),
    Order.aggregate([
      { $match: { createdAt: { $gte: since }, status: { $nin: ["cancelled", "refunded"] } } },
      { $group: { _id: null, total: { $sum: "$total" } } },
    ]),
    Order.find().sort({ createdAt: -1 }).limit(8).lean(),
    stockRows({ lowOnly: true }),
  ]);
  return { todayCount, pending, sales: (revenue[0]?.total as number | undefined) ?? 0, recent, lowCount: low.length };
}
