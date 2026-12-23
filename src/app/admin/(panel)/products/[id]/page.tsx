import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminForm } from "@/components/admin/AdminForm";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { dateInput } from "@/lib/format";
import { Category, Product } from "@/models";
import { deleteProduct } from "../actions";
import { ProductForm } from "../ProductForm";

export const metadata = { title: "Edit product" };

export default async function EditProduct({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin("manager");
  const { id } = await params;
  await db();
  const [p, cats] = await Promise.all([/^[a-f\d]{24}$/i.test(id) ? Product.findById(id).lean() : null, Category.find().sort({ sortOrder: 1 }).lean()]);
  if (!p) notFound();
  return (
    <>
      <Link href="/admin/products" className="text-sm text-brand underline">← Products</Link>
      <h1 className="h1 mt-2">Edit: {p.nameBn}</h1>
      <ProductForm categories={cats.map((c) => ({ id: String(c._id), name: c.nameBn }))} v={{
        id, nameBn: p.nameBn, nameEn: p.nameEn, slug: p.slug, category: String(p.category), descriptionBn: p.descriptionBn ?? "", descriptionEn: p.descriptionEn ?? "",
        ingredients: p.ingredients ?? "", origin: p.origin ?? "", production: p.production ?? "", storage: p.storage ?? "", shelfLife: p.shelfLife ?? "", videoUrl: p.videoUrl ?? "",
        status: p.status, featured: p.featured, seasonal: p.seasonal, inSeason: p.inSeason, discountType: p.discount?.type, discountValue: p.discount?.value,
        discountStart: dateInput(p.discount?.startsAt), discountEnd: dateInput(p.discount?.endsAt),
        seoTitle: p.seo?.title ?? "", seoDescription: p.seo?.description ?? "", noindex: p.seo?.noindex,
        images: p.images.map((i) => ({ url: i.url ?? "", alt: i.alt ?? "" })),
        variants: p.variants.map((v) => ({ _id: String(v._id), label: v.label, sku: v.sku, price: v.price ?? 0, stock: v.stock ?? 0, lowStockAt: v.lowStockAt ?? 5, active: v.active })),
      }} />
      <div className="card mt-6 border-sale/30"><h2 className="mb-2 font-semibold text-sale">Delete product</h2>
        <AdminForm action={deleteProduct} submit="Delete this product" variant="danger" confirm="Delete this product permanently? Past orders keep their details.">
          <input type="hidden" name="id" value={id} /><p className="text-sm text-muted">To just hide it, set the status to Draft instead.</p></AdminForm></div>
    </>
  );
}
