import { z } from "zod";
import { db } from "@/lib/db";
import { UserError } from "@/lib/errors";
import { salePrice, type Discount } from "@/lib/pricing";
import { Category, DeliveryZone, Product } from "@/models";
import { evaluateCoupon } from "./coupons";
import { quoteDelivery } from "./delivery";

export const cartInput = z.object({
  items: z.array(z.object({ p: z.string().length(24), v: z.string().length(24), q: z.number().int().min(1).max(50) })).max(30),
  coupon: z.string().trim().max(30).optional(),
  district: z.string().max(60).optional(),
});

export type CartLine = {
  productId: string; variantId: string; slug: string; name: string; variant: string; image: string;
  unitPrice: number; listPrice: number; qty: number; stock: number;
  /** ok: can be bought. adjusted: quantity lowered to stock. Others block checkout. */
  state: "ok" | "adjusted" | "soldout" | "offseason" | "unavailable";
};
export type CartQuote = {
  lines: CartLine[];
  subtotal: number;
  couponCode: string | null; couponDiscount: number; couponError: string | null;
  delivery: { zone: string; charge: number; eta: string; free: boolean; freeAbove: number | null } | null;
  deliveryUnavailable: boolean;
  zones: { name: string; charge: number; eta: string; freeAbove: number | null }[];
  total: number;
  canCheckout: boolean;
};

/** Prices a cart from the database. The browser only says which items and how many. */
export async function priceCart(raw: unknown): Promise<CartQuote> {
  const input = cartInput.parse(raw);
  await db();
  const products = await Product.find({ _id: { $in: [...new Set(input.items.map((i) => i.p))] }, status: "published" }).lean();
  const cats = await Category.find({ _id: { $in: products.map((p) => p.category) }, visible: true }).lean();
  const catById = new Map(cats.map((c) => [String(c._id), c]));
  const productById = new Map(products.map((p) => [String(p._id), p]));

  const lines = input.items.map<CartLine>((item) => {
    const p = productById.get(item.p);
    const v = p?.variants.find((x) => String(x._id) === item.v && x.active);
    const cat = p && catById.get(String(p.category));
    if (!p || !v || !cat) return { productId: item.p, variantId: item.v, slug: "", name: "এই পণ্যটি", variant: "", image: "", unitPrice: 0, listPrice: 0, qty: item.q, stock: 0, state: "unavailable" };
    const stock = v.stock ?? 0;
    const offSeason = (cat.seasonal && !cat.inSeason) || (p.seasonal && !p.inSeason);
    const qty = Math.min(item.q, Math.max(stock, 1));
    return {
      productId: item.p, variantId: item.v, slug: p.slug, name: p.nameBn, variant: v.label, image: p.images[0]?.url ?? "",
      unitPrice: salePrice(v.price ?? 0, p.discount as Discount), listPrice: v.price ?? 0, qty, stock,
      state: offSeason ? "offseason" : stock === 0 ? "soldout" : qty < item.q ? "adjusted" : "ok",
    };
  });

  const buyable = lines.filter((l) => l.state === "ok" || l.state === "adjusted");
  const subtotal = buyable.reduce((s, l) => s + l.unitPrice * l.qty, 0);

  let couponDiscount = 0, couponError: string | null = null, couponCode: string | null = null;
  if (input.coupon && subtotal > 0) {
    try {
      const r = await evaluateCoupon(input.coupon, subtotal);
      couponDiscount = r.discount; couponCode = r.coupon.code;
    } catch (e) {
      if (!(e instanceof UserError)) throw e;
      couponError = e.bn ?? e.message;
    }
  }

  const zones = (await DeliveryZone.find({ active: true }).sort({ charge: 1 }).lean()).map((z) => ({ name: z.name, charge: z.charge ?? 0, eta: z.eta ?? "", freeAbove: z.freeAbove ?? null }));
  const delivery = input.district && subtotal > 0 ? await quoteDelivery(input.district, subtotal) : null;
  const deliveryUnavailable = !!input.district && subtotal > 0 && !delivery;

  return {
    lines, subtotal, couponCode, couponDiscount, couponError, delivery, deliveryUnavailable, zones,
    total: subtotal - couponDiscount + (delivery?.charge ?? 0),
    canCheckout: lines.length > 0 && lines.every((l) => l.state === "ok" || l.state === "adjusted"),
  };
}
