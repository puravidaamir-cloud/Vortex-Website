import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // react-pdf loads fonts and its layout engine at runtime: keep it out of the server bundle.
  serverExternalPackages: ["@react-pdf/renderer"],
  // PDFs (invoice, order form) read these files by path, so they must ship with every server route.
  outputFileTracingIncludes: {
    "/**": ["./node_modules/vazirmatn/fonts/ttf/Vazirmatn-Regular.ttf", "./node_modules/vazirmatn/fonts/ttf/Vazirmatn-Bold.ttf", "./public/brand/logo-white.png"],
  },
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
