import type { Metadata } from "next";
import { TrackView } from "@/components/shop/TrackView";

export const metadata: Metadata = { title: "অর্ডার ট্র্যাক করুন", robots: { index: false, follow: false } };

export default function TrackPage() {
  return <TrackView />;
}
