import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { CategoryForm } from "../CategoryForm";

export const metadata = { title: "New category" };

export default async function NewCategory() {
  await requireAdmin("manager");
  return (<><Link href="/admin/categories" className="text-sm text-brand underline">← Categories</Link><h1 className="h1 mt-2">New category</h1><CategoryForm /></>);
}
