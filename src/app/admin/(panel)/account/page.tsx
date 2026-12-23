import { AdminForm } from "@/components/admin/AdminForm";
import { requireAdmin } from "@/lib/auth";
import { changeOwnPassword } from "@/app/admin/auth-actions";

export const metadata = { title: "My account" };

export default async function Account() {
  const me = await requireAdmin();
  return (
    <>
      <h1 className="h1">My account</h1>
      <p className="mb-4 text-sm text-muted">{me.name} · {me.email} · {me.role}</p>
      <div className="card max-w-md">
        <h2 className="mb-3 font-semibold">Change password</h2>
        <AdminForm action={changeOwnPassword} submit="Change password" resetOnSuccess>
          <div><label className="label">Current password</label><input name="current" type="password" required autoComplete="current-password" className="input" /></div>
          <div><label className="label">New password (10+ characters)</label><input name="next" type="password" required minLength={10} autoComplete="new-password" className="input" /></div>
          <div><label className="label">Repeat new password</label><input name="confirm" type="password" required autoComplete="new-password" className="input" /></div>
        </AdminForm>
      </div>
    </>
  );
}
