import Link from "next/link";

export function Pager({ page, pages, path, params }: { page: number; pages: number; path: string; params: Record<string, string | undefined> }) {
  if (pages <= 1) return null;
  const href = (p: number) => {
    const sp = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...params, page: String(p) })) if (v) sp.set(k, v);
    return `${path}?${sp}`;
  };
  return (
    <div className="mt-4 flex items-center justify-between text-sm">
      {page > 1 ? <Link className="btn-outline" href={href(page - 1)}>← Previous</Link> : <span />}
      <span className="text-muted">Page {page} of {pages}</span>
      {page < pages ? <Link className="btn-outline" href={href(page + 1)}>Next →</Link> : <span />}
    </div>
  );
}
