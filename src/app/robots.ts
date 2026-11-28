import { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/profile";

export const dynamic = "force-static";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // /_bw/ and /studio belong to the owner-only Blog Writer behind the gateway.
      disallow: ["/_bw/", "/studio"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
