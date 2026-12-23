export type Discount = {
  type: "none" | "percent" | "fixed";
  value: number;
  startsAt?: Date | null;
  endsAt?: Date | null;
};

export function isLive(window: { startsAt?: Date | null; endsAt?: Date | null }, now = new Date()) {
  return (!window.startsAt || window.startsAt <= now) && (!window.endsAt || window.endsAt >= now);
}

/** The price a customer pays for one unit, in whole taka. */
export function salePrice(price: number, discount?: Discount | null, now = new Date()) {
  if (!discount || discount.type === "none" || !isLive(discount, now)) return price;
  const off = discount.type === "percent" ? Math.round((price * discount.value) / 100) : discount.value;
  return Math.max(0, price - off);
}

export function couponAmount(
  coupon: { type: "percent" | "fixed"; value: number; maxDiscount?: number | null },
  subtotal: number,
) {
  let off = coupon.type === "percent" ? Math.round((subtotal * coupon.value) / 100) : coupon.value;
  if (coupon.maxDiscount) off = Math.min(off, coupon.maxDiscount);
  return Math.min(off, subtotal);
}
