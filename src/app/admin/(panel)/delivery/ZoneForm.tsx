import { AdminForm } from "@/components/admin/AdminForm";
import { DIVISIONS } from "@/data/bd-districts";
import { saveZone } from "./actions";

export type ZoneValues = { id?: string; name?: string; charge?: number; freeAbove?: number; eta?: string; districts?: string[]; isDefault?: boolean; active?: boolean };

export function ZoneForm({ v = {} }: { v?: ZoneValues }) {
  return (
    <AdminForm action={saveZone} submit={v.id ? "Save changes" : "Create zone"}>
      <input type="hidden" name="id" value={v.id ?? ""} />
      <div className="card grid gap-4 md:grid-cols-2">
        <div><label className="label">Zone name *</label><input name="name" required defaultValue={v.name} placeholder="Inside Dhaka" className="input" /></div>
        <div><label className="label">Delivery charge (৳) *</label><input name="charge" type="number" min={0} required defaultValue={v.charge} className="input" /></div>
        <div><label className="label">Free delivery above (৳)</label><input name="freeAbove" type="number" min={1} defaultValue={v.freeAbove} className="input" /></div>
        <div><label className="label">Delivery time shown to customers</label><input name="eta" defaultValue={v.eta} placeholder="2-3 working days" className="input" /></div>
        <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="isDefault" defaultChecked={v.isDefault} className="size-5 accent-brand" /> Default zone: every district not listed in another zone</label>
        <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={v.active ?? true} className="size-5 accent-brand" /> Active</label>
      </div>
      <div className="card">
        <h2 className="mb-2 font-semibold">Districts in this zone</h2>
        {Object.entries(DIVISIONS).map(([division, list]) => (
          <details key={division} className="border-b border-line py-1 last:border-0" open={list.some((d) => v.districts?.includes(d))}>
            <summary className="flex min-h-11 cursor-pointer items-center font-medium">{division} division</summary>
            <div className="grid grid-cols-2 gap-x-3 pb-2 sm:grid-cols-3 md:grid-cols-4">
              {list.map((d) => (<label key={d} className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="districts" value={d} defaultChecked={v.districts?.includes(d)} className="size-5 accent-brand" /> {d}</label>))}
            </div>
          </details>
        ))}
      </div>
    </AdminForm>
  );
}
