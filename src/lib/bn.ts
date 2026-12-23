import type { OrderStatus } from "./order-status";

export const STATUS_BN: Record<OrderStatus, string> = {
  pending: "অর্ডার গ্রহণ করা হয়েছে",
  confirmed: "অর্ডার নিশ্চিত হয়েছে",
  processing: "প্রস্তুত করা হচ্ছে",
  shipped: "ডেলিভারির জন্য পাঠানো হয়েছে",
  delivered: "ডেলিভারি সম্পন্ন",
  cancelled: "অর্ডার বাতিল করা হয়েছে",
  refunded: "টাকা ফেরত দেওয়া হয়েছে",
};

export const PAYMENT_BN = { unpaid: "পরিশোধ হয়নি", paid: "পরিশোধিত", refunded: "ফেরত দেওয়া হয়েছে" } as const;

const dateFmt = new Intl.DateTimeFormat("bn-BD", { timeZone: "Asia/Dhaka", day: "numeric", month: "long", year: "numeric" });
const timeFmt = new Intl.DateTimeFormat("bn-BD", { timeZone: "Asia/Dhaka", hour: "numeric", minute: "2-digit", hour12: true });
const hour24 = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", hour: "numeric", hour12: false });

export const bnDate = (v: Date | string) => dateFmt.format(new Date(v));

/** e.g. "২৩ ডিসেম্বর, ২০২৬, সকাল ৮:২৯" */
export function bnDateTime(v: Date | string) {
  const d = new Date(v);
  const h = Number(hour24.format(d)) % 24;
  const period = h < 4 ? "রাত" : h < 12 ? "সকাল" : h < 15 ? "দুপুর" : h < 18 ? "বিকাল" : h < 20 ? "সন্ধ্যা" : "রাত";
  const time = timeFmt.format(d).replace(/\s?(AM|PM|am|pm|এএম|পিএম)\s?/g, "").trim();
  return `${dateFmt.format(d)}, ${period} ${time}`;
}
