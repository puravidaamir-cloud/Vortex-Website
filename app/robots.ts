import type { MetadataRoute } from "next";
import { siteUrl } from "@/i18n/paths";

export default function robots(): MetadataRoute.Robots {
  const private_ = ["/account", "/admin", "/api/", "/design-system"];
  const auth = ["/login", "/register", "/forgot-password", "/reset-password", "/verify-email"];
  return {
    rules: { userAgent: "*", allow: "/", disallow: [...private_, ...auth, ...auth.map((p) => `/fa${p}`), "/fa/design-system"] },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
