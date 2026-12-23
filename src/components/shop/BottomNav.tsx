"use client";

import { House, LayoutGrid, PackageSearch, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCartCount } from "./cart-store";

const ITEMS = [
  { href: "/", label: "হোম", Icon: House },
  { href: "/categories", label: "ক্যাটাগরি", Icon: LayoutGrid },
  { href: "/cart", label: "কার্ট", Icon: ShoppingCart },
  { href: "/track", label: "অর্ডার", Icon: PackageSearch },
];
// The product page has its own buy bar, and checkout should stay free of distractions.
const HIDDEN_ON = ["/product/", "/checkout", "/order-success"];

export function BottomNav() {
  const path = usePathname();
  const count = useCartCount();
  if (HIDDEN_ON.some((p) => path.startsWith(p))) return null;
  return (
    <nav aria-label="প্রধান মেনু" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
      <ul className="grid grid-cols-4">
        {ITEMS.map(({ href, label, Icon }) => {
          const active = href === "/" ? path === "/" : path.startsWith(href);
          return (
            <li key={href}>
              <Link href={href} aria-current={active ? "page" : undefined} className={`relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium ${active ? "text-brand" : "text-muted"}`}>
                <Icon size={22} aria-hidden />
                {label}
                {href === "/cart" && count > 0 && <span className="absolute left-1/2 top-1 ml-2 flex min-w-5 items-center justify-center rounded-full bg-sale px-1 text-[11px] font-bold leading-5 text-white">{count}</span>}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
