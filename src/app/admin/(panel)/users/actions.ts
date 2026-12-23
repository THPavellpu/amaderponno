"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { flag, guarded, str } from "@/lib/action";
import { hashPassword, requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { UserError } from "@/lib/errors";
import { ROLES } from "@/lib/roles";
import { AdminUser } from "@/models";
import { audit } from "@/services/audit";

const password = z.string().min(10, "The password must be at least 10 characters");

export const createUser = guarded(async (fd) => {
  const me = await requireAdmin("owner");
  await db();
  const data = z.object({ name: z.string().min(1, "Enter a name").max(80), email: z.string().email("Enter a valid email"), role: z.enum(ROLES), password }).parse({
    name: str(fd, "name"), email: str(fd, "email").toLowerCase(), role: str(fd, "role"), password: String(fd.get("password") ?? ""),
  });
  await AdminUser.create({ name: data.name, email: data.email, role: data.role, passwordHash: await hashPassword(data.password) });
  await audit(me.email, `Created ${data.role} account`, data.email);
  revalidatePath("/admin/users");
});

export const updateUser = guarded(async (fd) => {
  const me = await requireAdmin("owner");
  await db();
  const id = str(fd, "id");
  const role = z.enum(ROLES).parse(str(fd, "role"));
  const active = flag(fd, "active");
  const user = await AdminUser.findById(id).orFail();
  const losesOwner = user.role === "owner" && user.active && (role !== "owner" || !active);
  if (losesOwner && (await AdminUser.countDocuments({ role: "owner", active: true, _id: { $ne: id } })) === 0) throw new UserError("There must always be at least one active owner.");
  if (id === me.id && !active) throw new UserError("You cannot switch off your own account.");
  const roleChanged = user.role !== role;
  user.role = role;
  user.active = active;
  const newPassword = String(fd.get("password") ?? "");
  if (newPassword) { password.parse(newPassword); user.passwordHash = await hashPassword(newPassword); }
  if (!active || newPassword || roleChanged) user.sessionVersion += 1; // forces a fresh sign-in
  await user.save();
  await audit(me.email, "Updated team member", user.email);
  revalidatePath("/admin/users");
});
