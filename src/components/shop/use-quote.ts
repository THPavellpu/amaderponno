"use client";

import { useEffect, useState } from "react";
import { quoteCart } from "@/app/(shop)/actions";
import type { CartQuote } from "@/services/cart";
import { setCoupon, setQty, useCartItems, useCoupon } from "./cart-store";

/** Keeps a server-priced copy of the cart up to date as the shopper changes it. */
export function useQuote(district?: string) {
  const items = useCartItems();
  const coupon = useCoupon();
  const key = JSON.stringify({ items, coupon, district });
  const [state, setState] = useState<{ key: string; quote: CartQuote | null; couponMsg: string }>({ key: "", quote: null, couponMsg: "" });

  useEffect(() => {
    const payload = JSON.parse(key) as { items: { p: string; v: string; q: number }[]; coupon: string; district?: string };
    if (!payload.items.length) return;
    let live = true;
    quoteCart({ items: payload.items, coupon: payload.coupon || undefined, district: payload.district || undefined }).then((quote) => {
      if (!live || !quote) return;
      setState((prev) => ({ key, quote, couponMsg: quote.couponError ?? (quote.couponCode ? "" : prev.couponMsg) }));
      if (quote.couponError) setCoupon("");
      for (const l of quote.lines) if (l.state === "adjusted") setQty(l.productId, l.variantId, l.qty);
    });
    return () => { live = false; };
  }, [key]);

  return {
    items,
    quote: items.length ? state.quote : null,
    loading: items.length > 0 && state.key !== key,
    couponMsg: state.couponMsg,
    dismissCouponMsg: () => setState((p) => ({ ...p, couponMsg: "" })),
  };
}
