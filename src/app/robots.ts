import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/cart", "/checkout", "/order-success/", "/order-tracking/", "/track", "/search"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
