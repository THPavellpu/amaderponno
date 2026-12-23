import type { ClientSession } from "mongoose";
import { UserError } from "@/lib/errors";
import { couponAmount, isLive } from "@/lib/pricing";
import { Coupon } from "@/models";

/** Checks a coupon against an order subtotal. Used by the cart preview and by order placement. */
export async function evaluateCoupon(code: string, subtotal: number, session?: ClientSession) {
  const coupon = await Coupon.findOne({ code: code.trim().toUpperCase(), active: true }).session(session ?? null);
  if (!coupon || !isLive(coupon)) throw new UserError("This coupon is not valid.", "কুপন কোডটি সঠিক নয় বা মেয়াদ শেষ।");
  if (subtotal < coupon.minOrder) throw new UserError(`This coupon needs an order of at least ৳${coupon.minOrder}.`, `এই কুপনের জন্য কমপক্ষে ৳${coupon.minOrder} টাকার পণ্য কিনতে হবে।`);
  if (coupon.usageLimit && coupon.usedCount >= coupon.usageLimit) throw new UserError("This coupon has been used up.", "এই কুপনের ব্যবহারের সীমা শেষ হয়ে গেছে।");
  return { coupon, discount: couponAmount(coupon, subtotal) };
}

/** Claims one use of the coupon. The check and the increment are one step, so two orders cannot both take the last use. */
export async function claimCoupon(id: unknown, session: ClientSession) {
  const claimed = await Coupon.findOneAndUpdate(
    { _id: id, $expr: { $or: [{ $eq: [{ $ifNull: ["$usageLimit", null] }, null] }, { $lt: ["$usedCount", "$usageLimit"] }] } },
    { $inc: { usedCount: 1 } },
    { session },
  );
  if (!claimed) throw new UserError("This coupon has been used up.", "এই কুপনের ব্যবহারের সীমা শেষ হয়ে গেছে।");
}
