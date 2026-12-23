import type { Metadata, Viewport } from "next";
import { SITE_NAME, SITE_URL } from "@/lib/site";
import "@fontsource-variable/inter";
import "@fontsource/hind-siliguri/bengali-400.css";
import "@fontsource/hind-siliguri/bengali-500.css";
import "@fontsource/hind-siliguri/bengali-600.css";
import "@fontsource/hind-siliguri/bengali-700.css";
import "./globals.css";


export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#126638" };

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: `${SITE_NAME} | খাঁটি ও প্রাকৃতিক খাবার`, template: `%s | ${SITE_NAME}` },
  description: "খাঁটি খেজুরের গুড়, মধু, ঘিসহ প্রাকৃতিক ও অর্গানিক খাবার অনলাইনে অর্ডার করুন। সারা দেশে ডেলিভারি, ক্যাশ অন ডেলিভারি।",
  openGraph: { type: "website", siteName: SITE_NAME, locale: "bn_BD", images: [{ url: "/brand/og.png", width: 1200, height: 630 }] },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="bn">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
