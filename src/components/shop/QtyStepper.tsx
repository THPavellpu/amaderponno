"use client";

import { Minus, Plus } from "lucide-react";

export function QtyStepper({ value, onChange, max = 50, label = "পরিমাণ" }: { value: number; onChange: (n: number) => void; max?: number; label?: string }) {
  const btn = "flex size-11 items-center justify-center rounded-lg text-ink disabled:text-muted/50";
  return (
    <div role="group" aria-label={label} className="inline-flex items-center rounded-lg border border-line bg-white">
      <button type="button" className={btn} aria-label="কমান" disabled={value <= 1} onClick={() => onChange(value - 1)}><Minus size={18} aria-hidden /></button>
      <span className="min-w-8 text-center font-semibold" aria-live="polite">{value}</span>
      <button type="button" className={btn} aria-label="বাড়ান" disabled={value >= max} onClick={() => onChange(value + 1)}><Plus size={18} aria-hidden /></button>
    </div>
  );
}
