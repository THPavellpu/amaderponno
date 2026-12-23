import { AdminForm } from "@/components/admin/AdminForm";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { SiteSettings } from "@/models";
import { saveSettings } from "./actions";

function Field({ name, label, value, type = "text", hint }: { name: string; label: string; value?: string; type?: string; hint?: string }) {
  return (
    <div><label className="label">{label}</label><input name={name} type={type} defaultValue={value ?? ""} className="input" />{hint && <p className="mt-1 text-xs text-muted">{hint}</p>}</div>
  );
}

export const metadata = { title: "Site settings" };

export default async function Settings() {
  await requireAdmin("manager");
  await db();
  const s = ((await SiteSettings.findOne({ key: "site" }).lean()) ?? {}) as unknown as Record<string, string | undefined>;
  return (
    <>
      <h1 className="h1">Site settings</h1>
      <p className="mb-4 text-sm text-muted">These details appear in the website footer and contact page.</p>
      <AdminForm action={saveSettings}>
        <div className="card grid gap-4 md:grid-cols-2">
          <Field name="businessName" value={s.businessName ?? "আমাদের পণ্য"} label="Business name *" /><Field name="phone" value={s.phone} label="Phone number" /><Field name="whatsapp" value={s.whatsapp} label="WhatsApp number" />
          <Field name="email" value={s.email} label="Email" type="email" />
          <div className="md:col-span-2"><Field name="address" value={s.address} label="Address" /></div>
          <Field name="facebook" value={s.facebook} label="Facebook page link" hint="https://…" /><Field name="youtube" value={s.youtube} label="YouTube link" hint="https://…" />
        </div>
      </AdminForm>
    </>
  );
}
