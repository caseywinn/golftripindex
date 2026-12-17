import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/api/",
          "/debug/",
          "/caddie/room/",
          "/design-test/",
          "/trips?",
          "/login",
          "/register",
          "/*/opengraph-image",
          "/*/twitter-image",
          "/opengraph-image",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
