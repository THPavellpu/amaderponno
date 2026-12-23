import type { Metadata } from "next";
import { CartView } from "@/components/shop/CartView";

export const metadata: Metadata = { title: "আমার কার্ট", robots: { index: false, follow: false } };

export default function CartPage() {
  return <CartView />;
}
