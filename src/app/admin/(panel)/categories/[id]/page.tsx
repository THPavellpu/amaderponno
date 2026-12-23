import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminForm } from "@/components/admin/AdminForm";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { Category } from "@/models";
import { deleteCategory } from "../actions";
import { CategoryForm } from "../CategoryForm";

export const metadata = { title: "Edit category" };

export default async function EditCategory({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("manager");
  const { id } = await params;
  await db();
  const c = /^[a-f\d]{24}$/i.test(id) ? await Category.findById(id).lean() : null;
  if (!c) notFound();
  return (
    <>
      <Link href="/admin/categories" className="text-sm text-brand underline">← Categories</Link>
      <h1 className="h1 mt-2">Edit: {c.nameBn}</h1>
      <CategoryForm v={{ id, nameBn: c.nameBn, nameEn: c.nameEn, slug: c.slug, introBn: c.introBn ?? "", introEn: c.introEn ?? "", image: c.image ?? "", sortOrder: c.sortOrder ?? 0,
        visible: c.visible, seasonal: c.seasonal, inSeason: c.inSeason, seoTitle: c.seo?.title ?? "", seoDescription: c.seo?.description ?? "", noindex: c.seo?.noindex }} />
      <div className="card mt-6 border-sale/30"><h2 className="mb-2 font-semibold text-sale">Delete category</h2>
        <AdminForm action={deleteCategory} submit="Delete this category" variant="danger" confirm="Delete this category permanently?">
          <input type="hidden" name="id" value={id} /><p className="text-sm text-muted">Only possible when it has no products.</p></AdminForm></div>
    </>
  );
}
