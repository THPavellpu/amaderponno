import { BottomNav } from "@/components/shop/BottomNav";
import { Footer } from "@/components/shop/Footer";
import { Header } from "@/components/shop/Header";
import { Toast } from "@/components/shop/Toast";
import { getCategories, getSiteInfo } from "@/services/catalog";

// Rendered when asked for (not at build time). The data underneath is cached for 2 minutes and refreshed when the admin saves.
export const dynamic = "force-dynamic";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const [categories, site] = await Promise.all([getCategories(), getSiteInfo()]);
  const links = categories.map((c) => ({ slug: c.slug, nameBn: c.nameBn }));
  return (
    <>
      <Header categories={links} />
      <main className="min-h-[60vh] pb-24 md:pb-10">{children}</main>
      <Footer site={site} categories={links} />
      <BottomNav />
      <Toast />
    </>
  );
}
