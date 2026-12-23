import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import { z } from "zod";
import { divisionOf, isUnitOf, DISTRICTS } from "@/data/bd-districts";
import { db } from "@/lib/db";
import { UserError } from "@/lib/errors";
import { NEXT_STATUSES, type OrderStatus } from "@/lib/order-status";
import { normalizePhone, PHONE_RE } from "@/lib/phone";
import { salePrice, type Discount } from "@/lib/pricing";
import { Category, Counter, Coupon, Order, Product } from "@/models";
import { claimCoupon, evaluateCoupon } from "./coupons";
import { quoteDelivery } from "./delivery";
import { moveStock } from "./inventory";

const customerInput = z
  .object({
    name: z.string().trim().min(2, "আপনার নাম লিখুন").max(80, "নামটি অনেক বড়"),
    phone: z.string().transform(normalizePhone).pipe(z.string().regex(PHONE_RE, "সঠিক মোবাইল নাম্বার দিন (যেমন: 01712345678)")),
    district: z.string().refine((d) => DISTRICTS.includes(d), "জেলা বেছে নিন"),
    upazila: z.string().trim().min(1, "থানা/উপজেলা বেছে নিন"),
    area: z.string().trim().max(120).default(""),
    address: z.string().trim().min(5, "সম্পূর্ণ ঠিকানা লিখুন (বাড়ি, রোড, এলাকা)").max(300),
    note: z.string().trim().max(300).default(""),
  })
  .superRefine((c, ctx) => {
    if (c.upazila && DISTRICTS.includes(c.district) && !isUnitOf(c.district, c.upazila)) {
      ctx.addIssue({ code: "custom", path: ["upazila"], message: "এই জেলার থানা/উপজেলা বেছে নিন" });
    }
  });

export const orderInput = z.object({
  customer: customerInput,
  // Only ids and quantities are accepted. Prices always come from the database.
  items: z
    .array(z.object({ productId: z.string().length(24), variantId: z.string().length(24), quantity: z.number().int().min(1).max(50) }))
    .min(1, "কার্টে কোনো পণ্য নেই")
    .max(30),
  couponCode: z.string().trim().max(30).optional(),
  /** A random id made by the browser, so a retried or double-tapped submit cannot create two orders. */
  requestId: z.string().min(8).max(64).optional(),
});

/** Server-side order creation. The storefront checkout calls this. */
export async function placeOrder(raw: z.input<typeof orderInput>) {
  const input = orderInput.parse(raw);
  await db();

  if (input.requestId) {
    const already = await Order.findOne({ requestId: input.requestId });
    if (already) return already;
  }
  let orderId = "";

  try {
    await mongoose.connection.transaction(async (session) => {
      const items = [];
      for (const line of input.items) {
        const product = await Product.findOne({ _id: line.productId, status: "published" }).session(session);
        const variant = product?.variants.find((v) => String(v._id) === line.variantId && v.active);
        if (!product || !variant) throw new UserError("An item in the cart is no longer available.", "কার্টের একটি পণ্য আর পাওয়া যাচ্ছে না। কার্ট আপডেট করুন।");
        const category = await Category.findById(product.category).session(session);
        const offSeason = (x: { seasonal: boolean; inSeason: boolean }) => x.seasonal && !x.inSeason;
        if (!category?.visible || offSeason(category) || offSeason(product)) {
          throw new UserError(`${product.nameBn} is not available right now.`, `‘${product.nameBn}’ এখন অর্ডার করা যাচ্ছে না।`);
        }
        await moveStock(session, { ...line, change: -line.quantity, reason: "Order", by: "system" });
        items.push({
          product: product._id,
          variantId: variant._id,
          name: product.nameBn,
          variant: variant.label,
          sku: variant.sku,
          listPrice: variant.price,
          unitPrice: salePrice(variant.price, product.discount as Discount),
          quantity: line.quantity,
        });
      }
      const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

      let couponDiscount = 0;
      let couponCode: string | undefined;
      if (input.couponCode) {
        const { coupon, discount } = await evaluateCoupon(input.couponCode, subtotal, session);
        await claimCoupon(coupon._id, session);
        couponDiscount = discount;
        couponCode = coupon.code;
      }

      const { district } = input.customer;
      const delivery = await quoteDelivery(district, subtotal, session);
      if (!delivery) throw new UserError("Delivery is not available to this district yet.", "এই জেলায় এখনো ডেলিভারি চালু হয়নি।");

      const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(new Date()).replaceAll("-", "");
      const counter = await Counter.findOneAndUpdate({ _id: `order-${day}` }, { $inc: { seq: 1 } }, { upsert: true, returnDocument: "after", session });

      const [order] = await Order.create(
        [{
          number: `AP-${day}-${String(counter!.seq).padStart(4, "0")}`,
          publicToken: randomBytes(24).toString("base64url"),
          requestId: input.requestId,
          customer: { ...input.customer, division: divisionOf(district) },
          items,
          subtotal,
          couponCode,
          couponDiscount,
          deliveryZone: delivery.zone,
          deliveryCharge: delivery.charge,
          total: subtotal - couponDiscount + delivery.charge,
          history: [{ status: "pending", at: new Date(), by: "customer" }],
        }],
        { session },
      );
      orderId = String(order._id);
    });
  } catch (error) {
    // Two taps at the same moment: the second one loses on the unique requestId. Return the first order.
    if ((error as { code?: number }).code === 11000 && input.requestId) {
      const first = await Order.findOne({ requestId: input.requestId });
      if (first) return first;
    }
    throw error;
  }

  return Order.findById(orderId).orFail();
}

export async function changeOrderStatus(id: string, to: OrderStatus, by: string, note = "") {
  await db();
  await mongoose.connection.transaction(async (session) => {
    const order = await Order.findById(id).session(session).orFail();
    const from = order.status as OrderStatus;
    if (!NEXT_STATUSES[from].includes(to)) throw new UserError(`An order cannot go from ${from} to ${to}.`);

    if (to === "cancelled") {
      for (const item of order.items) {
        // Skip items whose product or weight option has since been deleted.
        const exists = await Product.exists({ _id: item.product, "variants._id": item.variantId }).session(session);
        if (exists) {
          await moveStock(session, {
            productId: String(item.product), variantId: String(item.variantId),
            change: item.quantity!, reason: `Cancelled ${order.number}`, by,
          });
        }
      }
      if (order.couponCode) {
        await Coupon.updateOne({ code: order.couponCode, usedCount: { $gt: 0 } }, { $inc: { usedCount: -1 } }, { session });
      }
    }
    if (to === "delivered") order.paymentStatus = "paid"; // cash collected on delivery
    if (to === "refunded") order.paymentStatus = "refunded";
    order.status = to;
    order.history.push({ status: to, at: new Date(), by, note });
    await order.save({ session });
  });
}
