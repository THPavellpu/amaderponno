import { unstable_cache } from "next/cache";
import { CATALOG_TAG } from "@/lib/cache-tags";
import { db } from "@/lib/db";
import { salePrice, type Discount } from "@/lib/pricing";
import { Category, DeliveryZone, Product, SiteSettings } from "@/models";

/** Everything the shop pages read goes through here. Results are plain data, cached for 2 minutes and refreshed at once when the admin saves. */
const cached = <A extends unknown[], R>(name: string, fn: (...args: A) => Promise<R>) =>
  unstable_cache(fn, [`catalog:${name}`], { tags: [CATALOG_TAG], revalidate: 120 });

export type VariantView = { id: string; label: string; price: number; sale: number; stock: number; low: boolean; available: boolean };
export type ProductView = {
  id: string; slug: string; nameBn: string; nameEn: string;
  categoryId: string; categorySlug: string; categoryName: string;
  images: { url: string; alt: string }[];
  variants: VariantView[];
  /** The weight option shown on cards and pre-selected on the product page. */
  def: VariantView | null;
  discountPercent: number;
  offSeason: boolean; soldOut: boolean; featured: boolean;
  descriptionBn: string; ingredients: string; origin: string; production: string; storage: string; shelfLife: string; videoUrl: string;
  seoTitle: string; seoDescription: string; noindex: boolean; updatedAt: string;
};
export type CategoryView = { id: string; slug: string; nameBn: string; nameEn: string; image: string; introBn: string; seasonal: boolean; inSeason: boolean; count: number; seoTitle: string; seoDescription: string; noindex: boolean };
export type SortKey = "new" | "price-asc" | "price-desc";
export const PER_PAGE = 12;

type CatDoc = { _id: unknown; slug: string; nameBn: string; seasonal: boolean; inSeason: boolean };

function productView(p: Awaited<ReturnType<typeof loadProducts>>[number], cat: CatDoc): ProductView {
  const variants = p.variants
    .filter((v) => v.active)
    .map<VariantView>((v) => {
      const sale = salePrice(v.price ?? 0, p.discount as Discount);
      return { id: String(v._id), label: v.label, price: v.price ?? 0, sale, stock: v.stock ?? 0, low: (v.stock ?? 0) > 0 && (v.stock ?? 0) <= (v.lowStockAt ?? 5), available: (v.stock ?? 0) > 0 };
    })
    .sort((a, b) => a.sale - b.sale);
  const def = variants.find((v) => v.available) ?? variants[0] ?? null;
  const offSeason = (cat.seasonal && !cat.inSeason) || (p.seasonal && !p.inSeason);
  return {
    id: String(p._id), slug: p.slug, nameBn: p.nameBn, nameEn: p.nameEn,
    categoryId: String(cat._id), categorySlug: cat.slug, categoryName: cat.nameBn,
    images: p.images.map((i) => ({ url: i.url ?? "", alt: i.alt || p.nameBn })).filter((i) => i.url),
    variants, def,
    discountPercent: def && def.price > def.sale ? Math.round(((def.price - def.sale) / def.price) * 100) : 0,
    offSeason, soldOut: !variants.some((v) => v.available), featured: p.featured,
    descriptionBn: p.descriptionBn ?? "", ingredients: p.ingredients ?? "", origin: p.origin ?? "", production: p.production ?? "",
    storage: p.storage ?? "", shelfLife: p.shelfLife ?? "", videoUrl: p.videoUrl ?? "",
    seoTitle: p.seo?.title ?? "", seoDescription: p.seo?.description ?? "", noindex: !!p.seo?.noindex,
    updatedAt: new Date(p.updatedAt ?? Date.now()).toISOString(),
  };
}

const loadProducts = (filter: Record<string, unknown>) => Product.find({ status: "published", ...filter }).sort({ createdAt: -1 }).lean();

async function visibleCategories() {
  await db();
  return Category.find({ visible: true }).sort({ sortOrder: 1, nameEn: 1 }).lean();
}

async function allViews(categoryId?: string) {
  const cats = await visibleCategories();
  const byId = new Map(cats.map((c) => [String(c._id), c]));
  const products = await loadProducts(categoryId ? { category: categoryId } : { category: { $in: cats.map((c) => c._id) } });
  return products.flatMap((p) => { const c = byId.get(String(p.category)); return c && p.variants.some((v) => v.active) ? [productView(p, c)] : []; });
}

const sorters: Record<SortKey, (a: ProductView, b: ProductView) => number> = {
  new: () => 0, // already newest first
  "price-asc": (a, b) => (a.def?.sale ?? 0) - (b.def?.sale ?? 0),
  "price-desc": (a, b) => (b.def?.sale ?? 0) - (a.def?.sale ?? 0),
};
const sortViews = (list: ProductView[], sort: SortKey) => [...list].sort(sorters[sort]);
/** Things people can actually buy come before sold-out or out-of-season ones. */
const buyableFirst = (list: ProductView[]) => [...list.filter((p) => !p.soldOut && !p.offSeason), ...list.filter((p) => p.soldOut || p.offSeason)];

export const getCategories = cached("categories", async (): Promise<CategoryView[]> => {
  const cats = await visibleCategories();
  const views = await allViews();
  return cats.map((c) => ({
    id: String(c._id), slug: c.slug, nameBn: c.nameBn, nameEn: c.nameEn, image: c.image ?? "", introBn: c.introBn ?? "",
    seasonal: c.seasonal, inSeason: c.inSeason, count: views.filter((p) => p.categoryId === String(c._id)).length,
    seoTitle: c.seo?.title ?? "", seoDescription: c.seo?.description ?? "", noindex: !!c.seo?.noindex,
  }));
});

export const getHome = cached("home", async () => {
  const [categories, views] = await Promise.all([getCategories(), allViews()]);
  const featured = buyableFirst(views.filter((p) => p.featured)).slice(0, 8);
  const rest = buyableFirst(views.filter((p) => !featured.includes(p)));
  return { categories, featured, latest: rest.slice(0, 12), total: views.length };
});

export const getCategoryPage = cached("category", async (slug: string, sort: SortKey, page: number) => {
  await db();
  const cat = await Category.findOne({ slug, visible: true }).lean();
  if (!cat) {
    const moved = await Category.findOne({ previousSlugs: slug, visible: true }).select("slug").lean();
    return moved ? ({ redirect: moved.slug } as const) : null;
  }
  const all = buyableFirst(sortViews(await allViews(String(cat._id)), sort));
  const category = (await getCategories()).find((c) => c.id === String(cat._id))!;
  const pages = Math.max(1, Math.ceil(all.length / PER_PAGE));
  const current = Math.min(Math.max(1, page), pages);
  return { category, products: all.slice((current - 1) * PER_PAGE, current * PER_PAGE), total: all.length, page: current, pages };
});

export const getProductPage = cached("product", async (slug: string) => {
  await db();
  const p = await Product.findOne({ slug, status: "published" }).lean();
  if (!p) {
    const moved = await Product.findOne({ previousSlugs: slug, status: "published" }).select("slug").lean();
    return moved ? ({ redirect: moved.slug } as const) : null;
  }
  const cat = await Category.findOne({ _id: p.category, visible: true }).lean();
  if (!cat || !p.variants.some((v) => v.active)) return null;
  const product = productView(p, cat);
  const related = buyableFirst((await allViews(String(cat._id))).filter((x) => x.id !== product.id)).slice(0, 8);
  return { product, related };
});

const SYNONYMS: Record<string, string[]> = {
  gur: ["গুড়"], gud: ["গুড়"], khejur: ["খেজুর", "date"], khajur: ["খেজুর", "date"], patali: ["পাটালি"], jhola: ["ঝোলা"], danadar: ["দানাদার"],
  modhu: ["মধু", "honey"], mod: ["মধু"], ghee: ["ঘি"], ghi: ["ঘি", "ghee"], aam: ["আম", "mango"], am: ["আম"], lichu: ["লিচু", "litchi"], kola: ["কলা", "banana"],
  badam: ["বাদাম", "nut"], kaju: ["কাজু", "cashew"], masala: ["মসলা", "spice"], moshla: ["মসলা", "spice"], holud: ["হলুদ", "turmeric"], morich: ["মরিচ", "chilli"],
  jira: ["জিরা", "cumin"], dhonia: ["ধনিয়া", "coriander"], chal: ["চাল", "rice"], dal: ["ডাল", "lentil"], tel: ["তেল", "oil"], sorisha: ["সরিষা", "mustard"],
  honey: ["মধু"], mango: ["আম"], jaggery: ["গুড়", "gur"], spice: ["মসলা"], spices: ["মসলা"],
};
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const norm = (s: string) => [...s.toLowerCase()].map((c) => (BN_DIGITS.includes(c) ? String(BN_DIGITS.indexOf(c)) : c)).join("");

export const searchProducts = cached("search", async (q: string, page: number) => {
  const tokens = norm(q).split(/\s+/).filter(Boolean).slice(0, 6);
  const views = await allViews();
  const hits = views
    .map((p) => {
      const hay = norm([p.nameBn, p.nameEn, p.slug.replaceAll("-", " "), p.categoryName].join(" "));
      const nameHay = norm(`${p.nameBn} ${p.nameEn}`);
      let score = 0;
      for (const t of tokens) {
        const options = [t, ...(SYNONYMS[t] ?? [])];
        if (!options.some((o) => hay.includes(o))) return null;
        score += options.some((o) => nameHay.includes(o)) ? 2 : 1;
      }
      return { p, score };
    })
    .filter((x): x is { p: ProductView; score: number } => !!x)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.p);
  const ordered = buyableFirst(hits);
  const pages = Math.max(1, Math.ceil(ordered.length / PER_PAGE));
  const current = Math.min(Math.max(1, page), pages);
  return { products: ordered.slice((current - 1) * PER_PAGE, current * PER_PAGE), total: ordered.length, page: current, pages };
});

export type SiteInfo = {
  businessName: string; phone: string; whatsapp: string; email: string; address: string; facebook: string; youtube: string;
  zones: { name: string; charge: number; freeAbove: number | null; eta: string; isDefault: boolean; districts: string[] }[];
};
export const getSiteInfo = cached("site", async (): Promise<SiteInfo> => {
  await db();
  const [s, zones] = await Promise.all([SiteSettings.findOne({ key: "site" }).lean(), DeliveryZone.find({ active: true }).sort({ charge: 1 }).lean()]);
  return {
    businessName: s?.businessName || "আমাদের পণ্য", phone: s?.phone ?? "", whatsapp: s?.whatsapp ?? "", email: s?.email ?? "",
    address: s?.address ?? "", facebook: s?.facebook ?? "", youtube: s?.youtube ?? "",
    zones: zones.map((z) => ({ name: z.name, charge: z.charge ?? 0, freeAbove: z.freeAbove ?? null, eta: z.eta ?? "", isDefault: z.isDefault, districts: z.districts })),
  };
});

export const getSitemapEntries = cached("sitemap", async () => {
  await db();
  const cats = await visibleCategories();
  const products = await loadProducts({ category: { $in: cats.map((c) => c._id) }, "seo.noindex": { $ne: true } });
  return {
    categories: cats.filter((c) => !c.seo?.noindex).map((c) => ({ slug: c.slug, updatedAt: new Date(c.updatedAt ?? Date.now()).toISOString() })),
    products: products.map((p) => ({ slug: p.slug, updatedAt: new Date(p.updatedAt ?? Date.now()).toISOString() })),
  };
});
