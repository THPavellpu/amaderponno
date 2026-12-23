"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { flag, guarded, num, str } from "@/lib/action";
import { requireAdmin } from "@/lib/auth";
import { db } from "@/lib/db";
import { UserError } from "@/lib/errors";
import { slugify } from "@/lib/format";
import { Category, Product } from "@/models";
import { refreshShop } from "@/lib/cache-tags";
import { audit } from "@/services/audit";
import { saveImage } from "@/services/uploads";

const schema = z.object({
  nameBn: z.string().min(1, "The Bengali name is required").max(80),
  nameEn: z.string().min(1, "The English name is required").max(80),
  introBn: z.string().max(3000),
  introEn: z.string().max(3000),
  sortOrder: z.number().int().min(0).max(9999),
  seoTitle: z.string().max(70, "SEO title: 70 characters at most"),
  seoDescription: z.string().max(170, "SEO description: 170 characters at most"),
});

export const saveCategory = guarded(async (fd) => {
  const user = await requireAdmin("manager");
  await db();
  const id = str(fd, "id");
  const data = schema.parse({
    nameBn: str(fd, "nameBn"), nameEn: str(fd, "nameEn"), introBn: str(fd, "introBn"), introEn: str(fd, "introEn"),
    sortOrder: num(fd, "sortOrder") ?? 0, seoTitle: str(fd, "seoTitle"), seoDescription: str(fd, "seoDescription"),
  });
  const slug = slugify(str(fd, "slug") || data.nameEn);
  if (!slug) throw new UserError("Enter a web address (slug) using English letters and numbers.");

  const doc = id ? await Category.findById(id).orFail() : new Category();
  if (id && doc.slug !== slug) doc.previousSlugs.push(doc.slug); // the storefront will 301 from old addresses
  const file = fd.get("image");
  if (file instanceof File && file.size > 0) doc.image = await saveImage(file);
  else if (flag(fd, "removeImage")) doc.image = "";

  doc.set({
    ...data, slug, visible: flag(fd, "visible"), seasonal: flag(fd, "seasonal"), inSeason: flag(fd, "inSeason"),
    seo: { title: data.seoTitle, description: data.seoDescription, noindex: flag(fd, "noindex") },
  });
  await doc.save();
  await audit(user.email, id ? "Edited category" : "Created category", slug);
  revalidatePath("/admin/categories");
  refreshShop();
  redirect("/admin/categories");
});

export const deleteCategory = guarded(async (fd) => {
  const user = await requireAdmin("manager");
  await db();
  const id = str(fd, "id");
  if (await Product.exists({ category: id })) throw new UserError("Move or delete this category's products first.");
  const doc = await Category.findByIdAndDelete(id);
  await audit(user.email, "Deleted category", doc?.slug);
  revalidatePath("/admin/categories");
  refreshShop();
  redirect("/admin/categories");
});
