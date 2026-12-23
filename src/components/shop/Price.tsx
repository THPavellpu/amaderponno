import { taka } from "@/lib/format";

export function Price({ sale, list, size = "md" }: { sale: number; list: number; size?: "md" | "lg" }) {
  const off = list > sale ? Math.round(((list - sale) / list) * 100) : 0;
  return (
    <span className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
      <span className={`font-bold text-brand-dark ${size === "lg" ? "text-2xl" : "text-base"}`}>{taka(sale)}</span>
      {off > 0 && (
        <>
          <span className={`text-muted line-through ${size === "lg" ? "text-base" : "text-xs"}`}>{taka(list)}</span>
          <span className={`font-semibold text-sale ${size === "lg" ? "text-sm" : "text-xs"}`}>{off}% ছাড়</span>
        </>
      )}
    </span>
  );
}
