import { AdminForm } from "@/components/admin/AdminForm";
import { saveCoupon } from "./actions";

export type CouponValues = { id?: string; code?: string; type?: string; value?: number; minOrder?: number; maxDiscount?: number; usageLimit?: number; startsAt?: string; endsAt?: string; active?: boolean };

export function CouponForm({ v = {} }: { v?: CouponValues }) {
  return (
    <AdminForm action={saveCoupon} submit={v.id ? "Save changes" : "Create coupon"}>
      <input type="hidden" name="id" value={v.id ?? ""} />
      <div className="card grid gap-4 md:grid-cols-3">
        <div><label className="label">Code *</label><input name="code" required defaultValue={v.code} placeholder="WINTER10" className="input uppercase" /></div>
        <div><label className="label">Type *</label><select name="type" defaultValue={v.type ?? "percent"} className="input"><option value="percent">Percent (%)</option><option value="fixed">Fixed amount (৳)</option></select></div>
        <div><label className="label">Amount *</label><input name="value" type="number" min={1} required defaultValue={v.value} className="input" /></div>
        <div><label className="label">Minimum order (৳)</label><input name="minOrder" type="number" min={0} defaultValue={v.minOrder ?? 0} className="input" /></div>
        <div><label className="label">Maximum discount (৳)</label><input name="maxDiscount" type="number" min={1} defaultValue={v.maxDiscount} className="input" /><p className="mt-1 text-xs text-muted">Caps a percentage coupon. Optional.</p></div>
        <div><label className="label">Total uses allowed</label><input name="usageLimit" type="number" min={1} defaultValue={v.usageLimit} className="input" /><p className="mt-1 text-xs text-muted">Empty means unlimited.</p></div>
        <div><label className="label">Starts</label><input name="startsAt" type="date" defaultValue={v.startsAt} className="input" /></div>
        <div><label className="label">Ends</label><input name="endsAt" type="date" defaultValue={v.endsAt} className="input" /></div>
        <label className="flex min-h-11 items-center gap-2 self-end text-sm"><input type="checkbox" name="active" defaultChecked={v.active ?? true} className="size-5 accent-brand" /> Active</label>
      </div>
    </AdminForm>
  );
}
