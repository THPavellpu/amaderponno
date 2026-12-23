"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { flag, guarded, day, str } from "@/lib/action";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { UserError } from "@/lib/errors";
import { slugify } from "@/lib/format";
import { InventoryMovement, Product } from "@/models";
import { refreshShop } from "@/lib/cache-tags";
import { audit } from "@/services/audit";
import { saveImage } from "@/services/uploads";

const MAX_IMAGES = 8;
const variantSchema = z.object({
  _id: z.string().optional(),
  label: z.string().trim().min(1, "Every weight option needs a label, like “500 g”").max(30),
  sku: z.string().trim().min(1, "Every weight option needs a SKU").max(40),
  price: z.number().int("Price must be a whole number").min(1, "Price must be at least ৳1"),
  stock: z.number().int().min(0).default(0),
  lowStockAt: z.number().int().min(0).default(5),
  active: z.boolean(),
});

const schema = z.object({
  nameBn: z.string().min(1, "The Bengali name is required").max(120),
  nameEn: z.string().min(1, "The English name is required").max(120),
  category: z.string().length(24, "Choose a category"),
  descriptionBn: z.string().max(8000), descriptionEn: z.string().max(8000),
  ingredients: z.string().max(1000), origin: z.string().max(300), production: z.string().max(2000),
  storage: z.string().max(1000), shelfLife: z.string().max(300), videoUrl: z.string().max(300),
  seoTitle: z.string().max(70, "SEO title: 70 characters at most"), seoDescription: z.string().max(170, "SEO description: 170 characters at most"),
});

function parseJson<T>(raw: string, schema: z.ZodType<T>, what: string) {
  try { return schema.parse(JSON.parse(raw || "[]")); }
  catch (e) { if (e instanceof z.ZodError) throw e; throw new UserError(`The ${what} could not be read. Reload the page and try again.`); }
}

export const saveProduct = guarded(async (fd) => {
  const user = await requireAdmin("manager");
  await db();
  const id = str(fd, "id");
  const data = schema.parse(Object.fromEntries(Object.keys(schema.shape).map((k) => [k, str(fd, k)])));
  const slug = slugify(str(fd, "slug") || data.nameEn);
  if (!slug) throw new UserError("Enter a web address (slug) using English letters and numbers.");

  const variants = parseJson(str(fd, "variants"), z.array(variantSchema), "weight options");
  const skus = variants.map((v) => v.sku.toUpperCase());
  if (new Set(skus).size !== skus.length) throw new UserError("Two weight options use the same SKU.");

  const status = str(fd, "status") === "published" ? "published" : "draft";
  if (status === "published" && !variants.some((v) => v.active)) throw new UserError("Add at least one active weight option before publishing.");

  const discountType = z.enum(["none", "percent", "fixed"]).parse(str(fd, "discountType") || "none");
  const discountValue = discountType === "none" ? 0 : Number(str(fd, "discountValue"));
  if (discountType !== "none" && (!Number.isInteger(discountValue) || discountValue < 1)) throw new UserError("Enter the discount as a whole number.");
  if (discountType === "percent" && discountValue > 90) throw new UserError("A percentage discount cannot be more than 90%.");
  if (discountType === "fixed" && variants.some((v) => v.active && discountValue >= v.price)) throw new UserError("The fixed discount must be smaller than every price.");
  const startsAt = day(fd, "discountStart"), endsAt = day(fd, "discountEnd", true);
  if (startsAt && endsAt && endsAt < startsAt) throw new UserError("The discount ends before it starts.");

  const doc = id ? await Product.findById(id).orFail() : new Product();
  if (id && doc.slug !== slug) doc.previousSlugs.push(doc.slug);

  // Images: keep the ones still listed, then add new uploads.
  const kept = parseJson(str(fd, "images"), z.array(z.object({ url: z.string(), alt: z.string().max(150) })), "images");
  const known = new Set(doc.images.map((i) => i.url));
  const images = kept.filter((i) => known.has(i.url));
  for (const file of fd.getAll("newImages")) {
    if (file instanceof File && file.size > 0) {
      if (images.length >= MAX_IMAGES) throw new UserError(`You can add up to ${MAX_IMAGES} images.`);
      images.push({ url: await saveImage(file), alt: data.nameBn });
    }
  }

  // Existing weight options are updated in place; their stock changes only through the Stock page.
  const added: { label: string; stock: number }[] = [];
  for (const v of variants) {
    const current = v._id ? doc.variants.id(v._id) : null;
    if (current) current.set({ label: v.label, sku: v.sku, price: v.price, lowStockAt: v.lowStockAt, active: v.active });
    else { doc.variants.push({ label: v.label, sku: v.sku, price: v.price, stock: v.stock, lowStockAt: v.lowStockAt, active: v.active }); if (v.stock) added.push({ label: v.label, stock: v.stock }); }
  }

  doc.set({
    nameBn: data.nameBn, nameEn: data.nameEn, slug, category: data.category, images, videoUrl: data.videoUrl,
    descriptionBn: data.descriptionBn, descriptionEn: data.descriptionEn, ingredients: data.ingredients, origin: data.origin,
    production: data.production, storage: data.storage, shelfLife: data.shelfLife, status,
    featured: flag(fd, "featured"), seasonal: flag(fd, "seasonal"), inSeason: flag(fd, "inSeason"),
    discount: { type: discountType, value: discountValue, startsAt, endsAt },
    seo: { title: data.seoTitle, description: data.seoDescription, noindex: flag(fd, "noindex") },
  });
  await doc.save();

  for (const a of added) {
    const saved = doc.variants.find((v) => v.label === a.label);
    await InventoryMovement.create({ product: doc._id, variantId: saved!._id, label: `${doc.nameEn} (${a.label})`, change: a.stock, after: a.stock, reason: "Opening stock", by: user.email });
  }
  await audit(user.email, id ? "Edited product" : "Created product", slug);
  revalidatePath("/admin", "layout");
  refreshShop();
  redirect("/admin/products");
});

export const deleteProduct = guarded(async (fd) => {
  const user = await requireAdmin("manager");
  await db();
  const doc = await Product.findByIdAndDelete(str(fd, "id"));
  await audit(user.email, "Deleted product", doc?.slug);
  revalidatePath("/admin", "layout");
  refreshShop();
  redirect("/admin/products");
});
