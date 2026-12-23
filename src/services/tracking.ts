import { db } from "@/lib/db";
import { normalizePhone } from "@/lib/phone";
import { DeliveryZone, Order } from "@/models";

export type OrderView = {
  number: string; token: string; status: string; paymentStatus: string; createdAt: string;
  customer: { name: string; phone: string; address: string; area: string; upazila: string; district: string; division: string; note: string };
  items: { name: string; variant: string; unitPrice: number; listPrice: number; quantity: number }[];
  subtotal: number; couponCode: string; couponDiscount: number; deliveryZone: string; deliveryCharge: number; eta: string; total: number;
  history: { status: string; at: string }[];
};

async function toView(o: NonNullable<Awaited<ReturnType<typeof Order.findOne>>>): Promise<OrderView> {
  const zone = await DeliveryZone.findOne({ name: o.deliveryZone }).lean();
  const c = o.customer!;
  return {
    number: o.number, token: o.publicToken, status: o.status, paymentStatus: o.paymentStatus, createdAt: o.createdAt.toISOString(),
    customer: { name: c.name, phone: c.phone, address: c.address, area: c.area ?? "", upazila: c.upazila ?? "", district: c.district, division: c.division ?? "", note: c.note ?? "" },
    items: o.items.map((i) => ({ name: i.name ?? "", variant: i.variant ?? "", unitPrice: i.unitPrice ?? 0, listPrice: i.listPrice ?? 0, quantity: i.quantity ?? 0 })),
    subtotal: o.subtotal ?? 0, couponCode: o.couponCode ?? "", couponDiscount: o.couponDiscount ?? 0,
    deliveryZone: o.deliveryZone ?? "", deliveryCharge: o.deliveryCharge ?? 0, eta: zone?.eta ?? "", total: o.total ?? 0,
    history: o.history.map((h) => ({ status: h.status ?? "", at: new Date(h.at!).toISOString() })),
  };
}

export async function orderByToken(token: string) {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  await db();
  const o = await Order.findOne({ publicToken: token });
  return o ? toView(o) : null;
}

/** For "track my order": the order number plus the phone number it was placed with. */
export async function orderByNumberAndPhone(number: string, phone: string) {
  await db();
  const o = await Order.findOne({ number: number.trim().toUpperCase(), "customer.phone": normalizePhone(phone) });
  return o ? toView(o) : null;
}
