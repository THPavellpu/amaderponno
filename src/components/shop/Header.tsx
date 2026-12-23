"use client";

import { ShoppingCart } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { SearchBar } from "./SearchBar";
import { useCartCount } from "./cart-store";

const SIMPLE = ["/cart", "/checkout", "/order-success", "/order-tracking"];

export function Header({ categories }: { categories: { slug: string; nameBn: string }[] }) {
  const path = usePathname();
  const count = useCartCount();
  const simple = SIMPLE.some((p) => path.startsWith(p));
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
        <Link href="/" className="flex shrink-0 items-center gap-2" aria-label="আমাদের পণ্য – হোম">
          <Image src="/brand/leaf.png" alt="" width={34} height={18} priority />
          <span className="text-xl font-bold text-brand-dark">আমাদের পণ্য</span>
        </Link>
        {!simple && <div className="mx-auto hidden w-full max-w-md md:block"><SearchBar /></div>}
        <nav className="ml-auto flex items-center gap-1 text-sm font-medium">
          <Link href="/track" className="hidden min-h-11 items-center rounded-lg px-3 hover:bg-mint md:flex">অর্ডার ট্র্যাক</Link>
          <Link href="/cart" className="relative flex min-h-11 min-w-11 items-center justify-center rounded-lg hover:bg-mint" aria-label={`কার্ট, ${count}টি পণ্য`}>
            <ShoppingCart size={24} aria-hidden />
            {count > 0 && <span className="absolute right-0.5 top-0.5 flex min-w-5 items-center justify-center rounded-full bg-sale px-1 text-xs font-bold leading-5 text-white">{count}</span>}
          </Link>
        </nav>
      </div>
      {!simple && <div className="px-4 pb-3 md:hidden"><SearchBar /></div>}
      {!simple && categories.length > 0 && (
        <nav aria-label="ক্যাটাগরি" className="hidden border-t border-line md:block">
          <ul className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4 text-sm font-medium">
            {categories.map((c) => (<li key={c.slug}><Link className="flex min-h-11 items-center whitespace-nowrap px-3 hover:text-brand" href={`/category/${c.slug}`}>{c.nameBn}</Link></li>))}
          </ul>
        </nav>
      )}
    </header>
  );
}
