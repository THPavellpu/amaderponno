"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { z } from "zod";
import { guarded, str } from "@/lib/action";
import { hashPassword, requireAdmin, signIn, signOut, startSession } from "@/lib/auth";
import { UserError } from "@/lib/errors";
import { AdminUser } from "@/models";
import { audit } from "@/services/audit";

export const login = guarded(async (fd) => {
  const email = z.string().email("Enter a valid email").parse(str(fd, "email").toLowerCase());
  await signIn(email, String(fd.get("password") ?? ""));
  redirect("/admin");
});

export async function logout() {
  await signOut();
  redirect("/admin/login");
}

export const changeOwnPassword = guarded(async (fd) => {
  const me = await requireAdmin();
  const next = String(fd.get("next") ?? "");
  if (next.length < 10) throw new UserError("The new password must be at least 10 characters.");
  if (next !== String(fd.get("confirm") ?? "")) throw new UserError("The two new passwords do not match.");
  const user = await AdminUser.findById(me.id).orFail();
  if (!(await bcrypt.compare(String(fd.get("current") ?? ""), user.passwordHash))) throw new UserError("Your current password is wrong.");
  user.passwordHash = await hashPassword(next);
  user.sessionVersion += 1; // signs out every other device
  await user.save();
  await startSession(me.id, user.sessionVersion);
  await audit(me.email, "Changed own password");
});
