import Image from "next/image";
import Link from "next/link";
import type { CategoryView } from "@/services/catalog";

export function CategoryIcons({ categories }: { categories: CategoryView[] }) {
  return (
    <ul className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:flex-wrap md:gap-6 md:overflow-visible md:px-0">
      {categories.map((c) => {
        const off = c.seasonal && !c.inSeason;
        return (
          <li key={c.id} className="shrink-0">
            <Link href={`/category/${c.slug}`} className="flex w-[76px] flex-col items-center gap-1.5 py-1 text-center md:w-24">
              <span className={`relative size-16 overflow-hidden rounded-full bg-mint ring-1 ring-line ${off ? "opacity-60" : ""}`}>
                {c.image ? <Image src={c.image} alt="" fill sizes="64px" className="object-cover" /> : <Image src="/brand/leaf.png" alt="" width={36} height={19} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-70" />}
              </span>
              <span className="text-[13px] font-medium leading-tight">{c.nameBn}</span>
              {off && <span className="-mt-1 text-[11px] text-muted">মৌসুম শেষ</span>}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
