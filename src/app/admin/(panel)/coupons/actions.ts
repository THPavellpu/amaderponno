"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { day, flag, guarded, num, str } from "@/lib/action";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { UserError } from "@/lib/errors";
import { Coupon } from "@/models";
import { audit } from "@/services/audit";

const schema = z.object({
  code: z.string().regex(/^[A-Za-z0-9_-]{3,20}$/, "The code needs 3–20 letters, numbers, dashes or underscores"),
  type: z.enum(["percent", "fixed"]),
  value: z.number("Enter the discount amount").int("Whole numbers only").min(1, "The discount must be at least 1"),
  minOrder: z.number().int().min(0).default(0),
  maxDiscount: z.number().int().min(1).optional(),
  usageLimit: z.number().int().min(1).optional(),
});

export const saveCoupon = guarded(async (fd) => {
  const user = await requireAdmin("manager");
  await db();
  const id = str(fd, "id");
  const data = schema.parse({ code: str(fd, "code"), type: str(fd, "type"), value: num(fd, "value"), minOrder: num(fd, "minOrder") ?? 0, maxDiscount: num(fd, "maxDiscount"), usageLimit: num(fd, "usageLimit") });
  if (data.type === "percent" && data.value > 90) throw new UserError("A percentage coupon cannot be more than 90%.");
  const startsAt = day(fd, "startsAt"), endsAt = day(fd, "endsAt", true);
  if (startsAt && endsAt && endsAt < startsAt) throw new UserError("The coupon ends before it starts.");
  const fields = { ...data, code: data.code.toUpperCase(), startsAt, endsAt, active: flag(fd, "active") };
  if (id) await Coupon.findByIdAndUpdate(id, fields, { runValidators: true }).orFail();
  else await Coupon.create(fields);
  await audit(user.email, id ? "Edited coupon" : "Created coupon", fields.code);
  revalidatePath("/admin/coupons");
  redirect("/admin/coupons");
});

export const deleteCoupon = guarded(async (fd) => {
  const user = await requireAdmin("manager");
  await db();
  const c = await Coupon.findByIdAndDelete(str(fd, "id"));
  await audit(user.email, "Deleted coupon", c?.code);
  revalidatePath("/admin/coupons");
  redirect("/admin/coupons");
});
