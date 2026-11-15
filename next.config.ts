import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  logging: {
    // Dev-only: Next logs every Server Function call WITH its arguments, which
    // would print passwords from the auth actions (brief §5: never log passwords).
    serverFunctions: false,
  },
  experimental: {
    // Two root layouts (public [locale] site + Farsi portal) → one app-wide 404.
    globalNotFound: true,
    // Product image uploads (admin) are capped at 5 MB; leave room for multipart overhead.
    serverActions: { bodySizeLimit: "6mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default withNextIntl(nextConfig);
