import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { JsonLd } from "./JsonLd";
import { SITE_URL } from "@/lib/site";

export function Breadcrumb({ trail }: { trail: { name: string; href?: string }[] }) {
  const all = [{ name: "হোম", href: "/" }, ...trail];
  return (
    <>
      <nav aria-label="breadcrumb" className="mb-3 text-sm text-muted">
        <ol className="flex flex-wrap items-center gap-1">
          {all.map((t, i) => (
            <li key={t.name} className="flex items-center gap-1">
              {i > 0 && <ChevronRight size={14} aria-hidden />}
              {t.href && i < all.length - 1 ? <Link href={t.href} className="hover:text-brand hover:underline">{t.name}</Link> : <span aria-current="page" className="text-ink">{t.name}</span>}
            </li>
          ))}
        </ol>
      </nav>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: all.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, ...(t.href ? { item: SITE_URL + t.href } : {}) })) }} />
    </>
  );
}
