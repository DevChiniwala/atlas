import type { MetadataRoute } from "next";
import { publicationOrigin } from "../publication.mjs";
export const dynamic = "force-static";
export default function robots(): MetadataRoute.Robots {
  const origin = publicationOrigin();
  return origin
    ? {
        rules: {
          userAgent: "*",
          allow: "/",
          disallow: ["/dashboard/", "/api/"],
        },
        sitemap: origin + "/sitemap.xml",
      }
    : { rules: { userAgent: "*", disallow: "/" } };
}
