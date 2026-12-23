import { AdminForm } from "@/components/admin/AdminForm";
import { ImageInput } from "@/components/admin/ImageInput";
import { saveCategory } from "./actions";

export type CategoryValues = {
  id?: string; nameBn?: string; nameEn?: string; slug?: string; introBn?: string; introEn?: string; image?: string;
  sortOrder?: number; visible?: boolean; seasonal?: boolean; inSeason?: boolean; seoTitle?: string; seoDescription?: string; noindex?: boolean;
};

const Check = ({ name, label, on }: { name: string; label: string; on?: boolean }) => (
  <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name={name} defaultChecked={on} className="size-5 accent-brand" /> {label}</label>
);

export function CategoryForm({ v = {} }: { v?: CategoryValues }) {
  return (
    <AdminForm action={saveCategory} submit={v.id ? "Save changes" : "Create category"}>
      <input type="hidden" name="id" value={v.id ?? ""} />
      <div className="card grid gap-4 md:grid-cols-2">
        <div><label className="label">Name (Bengali) *</label><input name="nameBn" required defaultValue={v.nameBn} className="input" /></div>
        <div><label className="label">Name (English) *</label><input name="nameEn" required defaultValue={v.nameEn} className="input" /></div>
        <div><label className="label">Web address (slug)</label><input name="slug" defaultValue={v.slug} placeholder="khejur-gur" className="input" />
          <p className="mt-1 text-xs text-muted">English letters, numbers and dashes. Leave empty to build it from the English name. Changing it later keeps the old address working.</p></div>
        <div><label className="label">Order on homepage</label><input name="sortOrder" type="number" min={0} defaultValue={v.sortOrder ?? 0} className="input" /><p className="mt-1 text-xs text-muted">Smaller numbers come first.</p></div>
        <div><label className="label">Introduction (Bengali)</label><textarea name="introBn" rows={4} defaultValue={v.introBn} className="input" /></div>
        <div><label className="label">Introduction (English)</label><textarea name="introEn" rows={4} defaultValue={v.introEn} className="input" /></div>
        <div className="md:col-span-2"><label className="label">Category image / icon</label>
          {v.image && <p className="mb-2 text-sm">Current: <a className="text-brand underline" href={v.image} target="_blank">view</a></p>}
          <ImageInput name="image" />
          {v.image && <Check name="removeImage" label="Remove current image" />}</div>
      </div>
      <div className="card">
        <h2 className="mb-1 font-semibold">Visibility</h2>
        <Check name="visible" label="Show on the website" on={v.visible ?? true} />
        <Check name="seasonal" label="This is a seasonal category" on={v.seasonal} />
        <Check name="inSeason" label="In season now (turn off to show “not in season” and stop orders)" on={v.inSeason ?? true} />
      </div>
      <div className="card grid gap-4 md:grid-cols-2">
        <h2 className="font-semibold md:col-span-2">SEO</h2>
        <div><label className="label">SEO title</label><input name="seoTitle" maxLength={70} defaultValue={v.seoTitle} className="input" /></div>
        <div><label className="label">SEO description</label><input name="seoDescription" maxLength={170} defaultValue={v.seoDescription} className="input" /></div>
        <Check name="noindex" label="Hide this page from Google" on={v.noindex} />
      </div>
    </AdminForm>
  );
}
