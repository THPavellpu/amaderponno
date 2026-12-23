"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { DISTRICTS } from "@/data/bd-districts";
import { flag, guarded, num, str } from "@/lib/action";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { UserError } from "@/lib/errors";
import { DeliveryZone } from "@/models";
import { refreshShop } from "@/lib/cache-tags";
import { audit } from "@/services/audit";

export const saveZone = guarded(async (fd) => {
  const user = await requireAdmin("manager");
  await db();
  const id = str(fd, "id");
  const data = z.object({
    name: z.string().min(1, "Give the zone a name").max(60),
    charge: z.number("Enter the delivery charge").int().min(0),
    freeAbove: z.number().int().min(1).optional(),
    eta: z.string().max(80),
  }).parse({ name: str(fd, "name"), charge: num(fd, "charge"), freeAbove: num(fd, "freeAbove"), eta: str(fd, "eta") });
  const districts = fd.getAll("districts").map(String).filter((d) => DISTRICTS.includes(d));
  const isDefault = flag(fd, "isDefault");
  if (!districts.length && !isDefault) throw new UserError("Choose at least one district, or make this the default zone for everywhere else.");

  const others = await DeliveryZone.find(id ? { _id: { $ne: id }, active: true } : { active: true });
  for (const d of districts) {
    const clash = others.find((z) => z.districts.includes(d));
    if (clash && flag(fd, "active")) throw new UserError(`${d} is already in “${clash.name}”. A district can only be in one active zone.`);
  }
  const fields = { ...data, districts, isDefault, active: flag(fd, "active") };
  const saved = id ? await DeliveryZone.findByIdAndUpdate(id, fields, { returnDocument: "after" }).orFail() : await DeliveryZone.create(fields);
  if (isDefault) await DeliveryZone.updateMany({ _id: { $ne: saved._id } }, { isDefault: false });
  await audit(user.email, id ? "Edited delivery zone" : "Created delivery zone", data.name);
  revalidatePath("/admin/delivery");
  refreshShop();
  redirect("/admin/delivery");
});

export const deleteZone = guarded(async (fd) => {
  const user = await requireAdmin("manager");
  await db();
  const z = await DeliveryZone.findByIdAndDelete(str(fd, "id"));
  await audit(user.email, "Deleted delivery zone", z?.name);
  revalidatePath("/admin/delivery");
  refreshShop();
  redirect("/admin/delivery");
});
