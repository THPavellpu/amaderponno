import type { Metadata } from "next";
import { CheckoutForm } from "@/components/shop/CheckoutForm";
import { geoForForm } from "@/data/bd-districts";

export const metadata: Metadata = { title: "চেকআউট", robots: { index: false, follow: false } };

export default function CheckoutPage() {
  return <CheckoutForm geo={geoForForm()} />;
}
