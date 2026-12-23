import { db } from "@/lib/db";
import { Product } from "@/models";

export type StockRow = { productId: string; variantId: string; name: string; label: string; sku: string; stock: number; lowStockAt: number; active: boolean };

export async function stockRows({ q = "", lowOnly = false }: { q?: string; lowOnly?: boolean } = {}) {
  await db();
  const match: Record<string, unknown> = {};
  if (q) {
    const rx = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
    match.$or = [{ nameBn: rx }, { nameEn: rx }, { "variants.sku": rx }];
  }
  const rows = await Product.aggregate([
    { $match: match },
    { $unwind: "$variants" },
    ...(lowOnly ? [{ $match: { "variants.active": true, $expr: { $lte: ["$variants.stock", "$variants.lowStockAt"] } } }] : []),
    { $sort: { nameEn: 1, "variants.price": 1 } },
    { $limit: 300 },
  ]);
  return rows.map<StockRow>((r) => ({
    productId: String(r._id),
    variantId: String(r.variants._id),
    name: r.nameBn,
    label: r.variants.label,
    sku: r.variants.sku,
    stock: r.variants.stock,
    lowStockAt: r.variants.lowStockAt,
    active: r.variants.active,
  }));
}
