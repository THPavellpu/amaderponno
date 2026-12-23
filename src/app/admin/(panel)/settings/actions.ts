"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { guarded, str } from "@/lib/action";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { SiteSettings } from "@/models";
import { refreshShop } from "@/lib/cache-tags";
import { audit } from "@/services/audit";

const url = z.string().max(200).refine((v) => v === "" || /^https?:\/\//.test(v), "Links must start with https://");

export const saveSettings = guarded(async (fd) => {
  const user = await requireAdmin("manager");
  await db();
  const data = z.object({
    businessName: z.string().min(1, "Business name is required").max(80),
    phone: z.string().max(30), whatsapp: z.string().max(30), address: z.string().max(300),
    email: z.string().max(100).refine((v) => v === "" || z.string().email().safeParse(v).success, "Enter a valid email"),
    facebook: url, youtube: url,
  }).parse(Object.fromEntries(["businessName", "phone", "whatsapp", "email", "address", "facebook", "youtube"].map((k) => [k, str(fd, k)])));
  await SiteSettings.findOneAndUpdate({ key: "site" }, data, { upsert: true, setDefaultsOnInsert: true });
  await audit(user.email, "Edited site settings");
  revalidatePath("/admin/settings");
  refreshShop();
});
