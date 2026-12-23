"use client";

import { useToast } from "./cart-store";

export function Toast() {
  const text = useToast();
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-20 z-50 flex justify-center px-4 md:bottom-6">
      {text && <p className="rounded-full bg-ink px-4 py-2 text-sm font-medium text-white shadow-lg">{text}</p>}
    </div>
  );
}
