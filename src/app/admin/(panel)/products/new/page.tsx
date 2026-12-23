import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { Category } from "@/models";
import { ProductForm } from "../ProductForm";

export const metadata = { title: "New product" };

export default async function NewProduct() {
  await requireAdmin("manager");
  await db();
  const cats = await Category.find().sort({ sortOrder: 1 }).lean();
  return (
    <>
      <Link href="/admin/products" className="text-sm text-brand underline">← Products</Link>
      <h1 className="h1 mt-2">New product</h1>
      {cats.length ? <ProductForm categories={cats.map((c) => ({ id: String(c._id), name: c.nameBn }))} />
        : <p className="card">Create a <Link className="text-brand underline" href="/admin/categories/new">category</Link> first.</p>}
    </>
  );
}
