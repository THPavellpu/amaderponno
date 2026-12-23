import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminForm } from "@/components/admin/AdminForm";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { DeliveryZone } from "@/models";
import { deleteZone } from "../actions";
import { ZoneForm } from "../ZoneForm";

export const metadata = { title: "Edit delivery zone" };

export default async function EditZone({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("manager");
  const { id } = await params;
  await db();
  const z = /^[a-f\d]{24}$/i.test(id) ? await DeliveryZone.findById(id).lean() : null;
  if (!z) notFound();
  return (
    <>
      <Link href="/admin/delivery" className="text-sm text-brand underline">← Delivery</Link>
      <h1 className="h1 mt-2">Edit: {z.name}</h1>
      <ZoneForm v={{ id, name: z.name, charge: z.charge, freeAbove: z.freeAbove ?? undefined, eta: z.eta ?? "", districts: z.districts, isDefault: z.isDefault, active: z.active }} />
      <div className="card mt-6 border-sale/30"><AdminForm action={deleteZone} submit="Delete zone" variant="danger" confirm="Delete this zone?"><input type="hidden" name="id" value={id} /></AdminForm></div>
    </>
  );
}
