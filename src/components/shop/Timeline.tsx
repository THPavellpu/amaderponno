import { Check } from "lucide-react";
import { STATUS_BN, bnDateTime } from "@/lib/bn";
import type { OrderStatus } from "@/lib/order-status";

const FLOW: OrderStatus[] = ["pending", "confirmed", "processing", "shipped", "delivered"];

export function Timeline({ status, history }: { status: string; history: { status: string; at: string }[] }) {
  if (status === "cancelled" || status === "refunded") {
    return (
      <div>
        <p className="rounded-lg bg-red-50 px-3 py-2 font-semibold text-sale">{STATUS_BN[status as OrderStatus]}</p>
        <ul className="mt-3 space-y-1 text-sm text-muted">{history.map((h, i) => <li key={i}>{STATUS_BN[h.status as OrderStatus] ?? h.status} · {bnDateTime(h.at)}</li>)}</ul>
      </div>
    );
  }
  const at = FLOW.indexOf(status as OrderStatus);
  return (
    <ol>
      {FLOW.map((s, i) => {
        const done = i <= at;
        const when = history.find((h) => h.status === s)?.at;
        return (
          <li key={s} className="relative flex gap-3 pb-5 last:pb-0" aria-current={i === at ? "step" : undefined}>
            {i < FLOW.length - 1 && <span aria-hidden className={`absolute left-[13px] top-7 h-[calc(100%-1.75rem)] w-0.5 ${i < at ? "bg-brand" : "bg-line"}`} />}
            <span className={`z-10 flex size-7 shrink-0 items-center justify-center rounded-full ${done ? "bg-brand text-white" : "border-2 border-line bg-white"} ${i === at && s !== "delivered" ? "ring-4 ring-mint" : ""}`}>{done && <Check size={16} aria-hidden />}</span>
            <div><p className={`font-semibold leading-7 ${done ? "" : "text-muted"}`}>{STATUS_BN[s]}</p>{when && <p className="text-sm text-muted">{bnDateTime(when)}</p>}</div>
          </li>
        );
      })}
    </ol>
  );
}
