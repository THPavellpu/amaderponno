import { AdminForm } from "@/components/admin/AdminForm";
import { saveProduct } from "./actions";
import { ImagesEditor, VariantsEditor, type ImageValue, type VariantValue } from "./ProductFields";

export type ProductValues = {
  id?: string; nameBn?: string; nameEn?: string; slug?: string; category?: string; descriptionBn?: string; descriptionEn?: string;
  ingredients?: string; origin?: string; production?: string; storage?: string; shelfLife?: string; videoUrl?: string;
  status?: string; featured?: boolean; seasonal?: boolean; inSeason?: boolean; discountType?: string; discountValue?: number;
  discountStart?: string; discountEnd?: string; seoTitle?: string; seoDescription?: string; noindex?: boolean;
  variants?: VariantValue[]; images?: ImageValue[];
};

const Check = ({ name, label, on }: { name: string; label: string; on?: boolean }) => (
  <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name={name} defaultChecked={on} className="size-5 accent-brand" /> {label}</label>
);
const Area = ({ name, label, v, rows = 3 }: { name: string; label: string; v?: string; rows?: number }) => (
  <div><label className="label">{label}</label><textarea name={name} rows={rows} defaultValue={v} className="input" /></div>
);

export function ProductForm({ v = {}, categories }: { v?: ProductValues; categories: { id: string; name: string }[] }) {
  return (
    <AdminForm action={saveProduct} submit={v.id ? "Save changes" : "Create product"}>
      <input type="hidden" name="id" value={v.id ?? ""} />
      <section className="card grid gap-4 md:grid-cols-2">
        <h2 className="font-semibold md:col-span-2">Basics</h2>
        <div><label className="label">Name (Bengali) *</label><input name="nameBn" required defaultValue={v.nameBn} className="input" /></div>
        <div><label className="label">Name (English) *</label><input name="nameEn" required defaultValue={v.nameEn} className="input" /></div>
        <div><label className="label">Category *</label>
          <select name="category" required defaultValue={v.category ?? ""} className="input"><option value="" disabled>Choose…</option>{categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <div><label className="label">Web address (slug)</label><input name="slug" defaultValue={v.slug} placeholder="pure-khejur-patali-gur" className="input" /></div>
        <div><label className="label">Status</label>
          <select name="status" defaultValue={v.status ?? "draft"} className="input"><option value="draft">Draft (hidden)</option><option value="published">Published</option></select></div>
        <div><Check name="featured" label="Show in “Today’s special”" on={v.featured} />
          <Check name="seasonal" label="Seasonal product" on={v.seasonal} />
          <Check name="inSeason" label="In season now" on={v.inSeason ?? true} /></div>
      </section>

      <section className="card"><h2 className="mb-3 font-semibold">Weight options, prices and stock</h2><VariantsEditor initial={v.variants ?? []} /></section>

      <section className="card grid gap-4 md:grid-cols-4">
        <h2 className="font-semibold md:col-span-4">Discount</h2>
        <div><label className="label">Type</label><select name="discountType" defaultValue={v.discountType ?? "none"} className="input"><option value="none">No discount</option><option value="percent">Percent (%)</option><option value="fixed">Fixed amount (৳)</option></select></div>
        <div><label className="label">Amount</label><input name="discountValue" type="number" min={0} defaultValue={v.discountValue || ""} className="input" /></div>
        <div><label className="label">Starts (optional)</label><input name="discountStart" type="date" defaultValue={v.discountStart} className="input" /></div>
        <div><label className="label">Ends (optional)</label><input name="discountEnd" type="date" defaultValue={v.discountEnd} className="input" /></div>
        <p className="text-xs text-muted md:col-span-4">The customer sees the price above with the discount applied, and the original price crossed out.</p>
      </section>

      <section className="card"><h2 className="mb-3 font-semibold">Photos</h2><ImagesEditor initial={v.images ?? []} /></section>

      <section className="card grid gap-4 md:grid-cols-2">
        <h2 className="font-semibold md:col-span-2">Details</h2>
        <Area name="descriptionBn" label="Description (Bengali)" v={v.descriptionBn} rows={5} /><Area name="descriptionEn" label="Description (English)" v={v.descriptionEn} rows={5} />
        <Area name="ingredients" label="Ingredients" v={v.ingredients} /><Area name="origin" label="Where it comes from" v={v.origin} />
        <Area name="production" label="How it is made" v={v.production} /><Area name="storage" label="Storage instructions" v={v.storage} />
        <div><label className="label">Shelf life</label><input name="shelfLife" defaultValue={v.shelfLife} className="input" /></div>
        <div><label className="label">Video link (optional)</label><input name="videoUrl" type="url" defaultValue={v.videoUrl} className="input" /></div>
      </section>

      <section className="card grid gap-4 md:grid-cols-2">
        <h2 className="font-semibold md:col-span-2">SEO</h2>
        <div><label className="label">SEO title</label><input name="seoTitle" maxLength={70} defaultValue={v.seoTitle} className="input" /></div>
        <div><label className="label">SEO description</label><input name="seoDescription" maxLength={170} defaultValue={v.seoDescription} className="input" /></div>
        <Check name="noindex" label="Hide this page from Google" on={v.noindex} />
      </section>
    </AdminForm>
  );
}
