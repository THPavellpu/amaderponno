import Image from "next/image";
import { NavLinks } from "@/components/admin/NavLinks";
import { requireAdmin } from "@/lib/auth";
import { atLeast } from "@/lib/roles";
import { logout } from "../auth-actions";

export const metadata = { title: "Admin", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

const NAV = [
  { href: "/admin", label: "Dashboard", role: "staff" },
  { href: "/admin/orders", label: "Orders", role: "staff" },
  { href: "/admin/products", label: "Products", role: "manager" },
  { href: "/admin/categories", label: "Categories", role: "manager" },
  { href: "/admin/stock", label: "Stock", role: "staff" },
  { href: "/admin/coupons", label: "Discounts & coupons", role: "manager" },
  { href: "/admin/delivery", label: "Delivery", role: "manager" },
  { href: "/admin/settings", label: "Site settings", role: "manager" },
  { href: "/admin/users", label: "Team", role: "owner" },
  { href: "/admin/account", label: "My account", role: "staff" },
] as const;

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdmin();
  const items = NAV.filter((n) => atLeast(user.role, n.role)).map(({ href, label }) => ({ href, label }));

  const signOut = (
    <form action={logout} className="mt-4">
      <p className="truncate text-xs text-white/70">{user.name} · {user.role}</p>
      <button className="mt-2 min-h-11 w-full rounded-lg border border-white/30 text-sm font-medium text-white hover:bg-white/10">Sign out</button>
    </form>
  );

  return (
    <div className="min-h-screen md:flex">
      <aside className="hidden w-60 shrink-0 flex-col bg-brand-dark p-4 md:flex">
        <div className="mb-6 rounded-lg bg-white p-2"><Image src="/brand/logo.png" alt="আমাদের পণ্য" width={160} height={108} className="mx-auto h-auto w-32" /></div>
        <NavLinks items={items} />
        <div className="mt-auto">{signOut}</div>
      </aside>
      <header className="sticky top-0 z-30 bg-brand-dark text-white md:hidden">
        <details>
          <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between px-4 font-semibold">
            <span>আমাদের পণ্য · Admin</span><span aria-hidden>☰ Menu</span>
          </summary>
          <div className="px-4 pb-4"><NavLinks items={items} />{signOut}</div>
        </details>
      </header>
      <main className="min-w-0 flex-1 p-4 md:p-8"><div className="mx-auto max-w-6xl">{children}</div></main>
    </div>
  );
}
