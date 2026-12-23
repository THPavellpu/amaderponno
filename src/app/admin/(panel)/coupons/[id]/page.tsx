import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminForm } from "@/components/admin/AdminForm";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { dateInput } from "@/lib/format";
import { Coupon } from "@/models";
import { deleteCoupon } from "../actions";
import { CouponForm } from "../CouponForm";

export const metadata = { title: "Edit coupon" };

export default async function EditCoupon({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("manager");
  const { id } = await params;
  await db();
  const c = /^[a-f\d]{24}$/i.test(id) ? await Coupon.findById(id).lean() : null;
  if (!c) notFound();
  return (
    <>
      <Link href="/admin/coupons" className="text-sm text-brand underline">← Coupons</Link>
      <h1 className="h1 mt-2">Edit: {c.code}</h1>
      <CouponForm v={{ id, code: c.code, type: c.type, value: c.value, minOrder: c.minOrder ?? 0, maxDiscount: c.maxDiscount ?? undefined, usageLimit: c.usageLimit ?? undefined, startsAt: dateInput(c.startsAt), endsAt: dateInput(c.endsAt), active: c.active }} />
      <div className="card mt-6 border-sale/30"><AdminForm action={deleteCoupon} submit="Delete coupon" variant="danger" confirm="Delete this coupon?"><input type="hidden" name="id" value={id} /></AdminForm></div>
    </>
  );
}
