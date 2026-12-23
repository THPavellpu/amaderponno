import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Breadcrumb } from "@/components/shop/Breadcrumb";
import { getCategories } from "@/services/catalog";

export const metadata: Metadata = { title: "সব ক্যাটাগরি", description: "খেজুরের গুড়, মধু, ঘিসহ আমাদের পণ্যের সব ক্যাটাগরি।", alternates: { canonical: "/categories" } };

export default async function Categories() {
  const categories = await getCategories();
  return (
    <div className="mx-auto max-w-6xl px-4 py-4">
      <Breadcrumb trail={[{ name: "সব ক্যাটাগরি" }]} />
      <h1 className="mb-4 text-xl font-bold md:text-2xl">সব ক্যাটাগরি</h1>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {categories.map((c) => (
          <li key={c.id}>
            <Link href={`/category/${c.slug}`} className="flex h-full items-center gap-3 rounded-card border border-line bg-white p-3 hover:bg-mint">
              <span className="relative size-14 shrink-0 overflow-hidden rounded-full bg-mint">
                {c.image ? <Image src={c.image} alt="" fill sizes="56px" className="object-cover" /> : <Image src="/brand/leaf.png" alt="" width={32} height={17} className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 opacity-70" />}
              </span>
              <span><span className="block font-semibold leading-tight">{c.nameBn}</span><span className="text-sm text-muted">{c.seasonal && !c.inSeason ? "মৌসুম শেষ" : `${c.count}টি পণ্য`}</span></span>
            </Link>
          </li>
        ))}
      </ul>
      {categories.length === 0 && <p className="card text-center text-muted">ক্যাটাগরি শীঘ্রই যোগ করা হবে।</p>}
    </div>
  );
}
