import { AdminForm } from "@/components/admin/AdminForm";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { dateTime } from "@/lib/format";
import { ROLES } from "@/lib/roles";
import { AdminUser, AuditLog } from "@/models";
import { createUser, updateUser } from "./actions";

export const metadata = { title: "Team" };

export default async function Users() {
  const me = await requireAdmin("owner");
  await db();
  const [users, logs] = await Promise.all([AdminUser.find().sort({ createdAt: 1 }).lean(), AuditLog.find().sort({ createdAt: -1 }).limit(25).lean()]);
  return (
    <>
      <h1 className="h1">Team</h1>
      <p className="mb-4 text-sm text-muted"><b>Staff</b>: orders and stock. <b>Manager</b>: also products, categories, coupons, delivery and settings. <b>Owner</b>: also this page.</p>
      <div className="space-y-3">
        {users.map((u) => (
          <AdminForm key={String(u._id)} action={updateUser} submit="Save" className="card flex flex-col gap-3 lg:flex-row lg:items-end">
            <input type="hidden" name="id" value={String(u._id)} />
            <div className="min-w-0 flex-1"><p className="font-medium">{u.name}{String(u._id) === me.id && " (you)"}</p><p className="truncate text-sm text-muted">{u.email}</p></div>
            <div><label className="label">Role</label><select name="role" defaultValue={u.role} className="input lg:w-36">{ROLES.map((r) => <option key={r}>{r}</option>)}</select></div>
            <div><label className="label">New password (optional)</label><input name="password" type="password" autoComplete="new-password" className="input lg:w-52" /></div>
            <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" name="active" defaultChecked={u.active} className="size-5 accent-brand" /> Active</label>
          </AdminForm>
        ))}
      </div>

      <h2 className="mb-2 mt-8 font-semibold">Add a team member</h2>
      <AdminForm action={createUser} submit="Add member" resetOnSuccess>
        <div className="card grid gap-4 md:grid-cols-4">
          <div><label className="label">Name</label><input name="name" required className="input" /></div>
          <div><label className="label">Email</label><input name="email" type="email" required className="input" /></div>
          <div><label className="label">Role</label><select name="role" defaultValue="staff" className="input">{ROLES.map((r) => <option key={r}>{r}</option>)}</select></div>
          <div><label className="label">Password (10+ characters)</label><input name="password" type="password" required minLength={10} autoComplete="new-password" className="input" /></div>
        </div>
      </AdminForm>

      <h2 className="mb-2 mt-8 font-semibold">Recent activity</h2>
      <div className="card overflow-x-auto p-0">
        <table className="data-table"><thead><tr><th>When</th><th>Who</th><th>What</th><th>Item</th></tr></thead>
          <tbody>{logs.map((l) => <tr key={String(l._id)}><td className="whitespace-nowrap">{dateTime(l.createdAt)}</td><td>{l.by}</td><td>{l.action}</td><td className="text-muted">{l.target}</td></tr>)}</tbody></table>
      </div>
    </>
  );
}
