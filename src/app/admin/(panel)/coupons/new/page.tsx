import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { CouponForm } from "../CouponForm";

export const metadata = { title: "New coupon" };

export default async function NewCoupon() {
  await requireAdmin("manager");
  return (<><Link href="/admin/coupons" className="text-sm text-brand underline">← Coupons</Link><h1 className="h1 mt-2">New coupon</h1><CouponForm /></>);
}
