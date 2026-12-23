import type { ClientSession } from "mongoose";
import { DeliveryZone } from "@/models";

/** The zone and charge for a district. A zone that lists the district wins over the default zone. */
export async function quoteDelivery(district: string, subtotal: number, session?: ClientSession) {
  const zone =
    (await DeliveryZone.findOne({ active: true, districts: district }).session(session ?? null)) ??
    (await DeliveryZone.findOne({ active: true, isDefault: true }).session(session ?? null));
  if (!zone) return null;
  const free = !!zone.freeAbove && subtotal >= zone.freeAbove;
  return { zone: zone.name, charge: free ? 0 : zone.charge, eta: zone.eta ?? "", freeAbove: zone.freeAbove ?? null, free };
}
