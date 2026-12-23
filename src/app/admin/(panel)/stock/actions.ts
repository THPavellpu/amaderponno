"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { guarded, str } from "@/lib/action";
import { requireAdmin } from "@/lib/auth";
import { UserError } from "@/lib/errors";
import { refreshShop } from "@/lib/cache-tags";
import { audit } from "@/services/audit";
import { adjustStock } from "@/services/inventory";

export const adjustStockAction = guarded(async (fd) => {
  const user = await requireAdmin();
  const ids = z.object({ productId: z.string().length(24), variantId: z.string().length(24) }).parse({ productId: str(fd, "productId"), variantId: str(fd, "variantId") });
  const change = Number(str(fd, "change"));
  if (!Number.isInteger(change) || change === 0) throw new UserError("Enter a whole number other than 0. Use a minus sign to remove stock.");
  const reason = str(fd, "reason") || "Correction";
  await adjustStock({ ...ids, change, reason, by: user.email });
  await audit(user.email, `Stock ${change > 0 ? "+" : ""}${change} (${reason})`, ids.variantId);
  revalidatePath("/admin", "layout");
  refreshShop();
});
