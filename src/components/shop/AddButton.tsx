"use client";

import { ShoppingCart } from "lucide-react";
import { addToCart } from "./cart-store";

/** "Add to cart" on a product card. Adds one of the card's shown weight option. */
export function AddButton({ productId, variantId, stock, reason }: { productId: string; variantId: string; stock: number; reason?: "soldout" | "offseason" }) {
  if (reason) {
    return <span className="flex min-h-11 w-full items-center justify-center rounded-lg bg-line/60 text-sm font-semibold text-muted">{reason === "soldout" ? "স্টক শেষ" : "মৌসুম শেষ"}</span>;
  }
  return (
    <button type="button" className="btn-primary w-full" onClick={() => addToCart(productId, variantId, 1, stock)}>
      <ShoppingCart size={16} aria-hidden /> কার্টে যোগ করুন
    </button>
  );
}
