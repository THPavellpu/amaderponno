import Link from "next/link";

/** Plain links, so Google can follow them. */
export function Pagination({ page, pages, href }: { page: number; pages: number; href: (page: number) => string }) {
  if (pages <= 1) return null;
  const nums = [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  return (
    <nav aria-label="পৃষ্ঠা" className="mt-6 flex flex-wrap items-center justify-center gap-2">
      {page > 1 && <Link rel="prev" href={href(page - 1)} className="btn-outline">← আগের</Link>}
      {nums.map((n, i) => (
        <span key={n} className="flex items-center gap-2">
          {i > 0 && n - nums[i - 1] > 1 && <span aria-hidden>…</span>}
          <Link href={href(n)} aria-current={n === page ? "page" : undefined} className={`flex size-11 items-center justify-center rounded-lg border text-sm font-semibold ${n === page ? "border-brand bg-brand text-white" : "border-line bg-white hover:bg-mint"}`}>{n}</Link>
        </span>
      ))}
      {page < pages && <Link rel="next" href={href(page + 1)} className="btn-outline">পরের →</Link>}
    </nav>
  );
}
