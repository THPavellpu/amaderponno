"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { guarded, str } from "@/lib/action";
import { requireAdmin } from "@/lib/auth";
import { ORDER_STATUSES } from "@/lib/order-status";
import { refreshShop } from "@/lib/cache-tags";
import { audit } from "@/services/audit";
import { changeOrderStatus } from "@/services/orders";

export const updateOrderStatus = guarded(async (fd) => {
  const to = z.enum(ORDER_STATUSES).parse(str(fd, "to"));
  const user = await requireAdmin(to === "refunded" ? "manager" : "staff");
  const id = z.string().length(24).parse(str(fd, "id"));
  await changeOrderStatus(id, to, user.email, str(fd, "note").slice(0, 200));
  await audit(user.email, `Order set to ${to}`, id);
  revalidatePath("/admin", "layout");
  refreshShop();
});
