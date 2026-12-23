import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { ZoneForm } from "../ZoneForm";

export const metadata = { title: "New delivery zone" };

export default async function NewZone() {
  await requireAdmin("manager");
  return (<><Link href="/admin/delivery" className="text-sm text-brand underline">← Delivery</Link><h1 className="h1 mt-2">New delivery zone</h1><ZoneForm /></>);
}
