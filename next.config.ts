import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const withNextIntl = createNextIntlPlugin("./i18n/request.ts");

const isDev = process.env.NODE_ENV === "development";

/** Origin of uploaded product images (R2/S3 public bucket); they load directly, unoptimized. */
function imageOrigin(): string {
  try {
    return process.env.S3_PUBLIC_BASE_URL ? new URL(process.env.S3_PUBLIC_BASE_URL).origin : "";
  } catch {
    return "";
  }
}

/**
 * Security headers (brief §5). The CSP is static, not nonce-based: nonces need
 * every page rendered per request, and this app prerenders static shells
 * (cacheComponents / PPR), so inline scripts are allowed by 'unsafe-inline'.
 * Everything else is locked to this origin.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  `img-src 'self' blob: data: ${imageOrigin()}`.trim(),
  "font-src 'self'",
  // Dev: hot reload uses a WebSocket, which some browsers don't count as 'self'.
  `connect-src 'self'${isDev ? " ws://localhost:* ws://127.0.0.1:*" : ""}`,
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  // HSTS only over HTTPS in production; on localhost it would pin http://localhost to HTTPS.
  ...(isDev ? [] : [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]),
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  cacheComponents: true,
  partialPrefetching: true,
  // react-pdf loads fonts and its layout engine at runtime: keep it out of the server bundle.
  serverExternalPackages: ["@react-pdf/renderer"],
  // PDFs (invoice, order form) read the fonts and logo by path, so they must ship with every server route.
  // public/images ships too: pages check which site photos exist (lib/images/site.ts).
  outputFileTracingIncludes: {
    "/**": [
      "./node_modules/vazirmatn/fonts/ttf/Vazirmatn-Regular.ttf",
      "./node_modules/vazirmatn/fonts/ttf/Vazirmatn-Bold.ttf",
      "./public/brand/logo-white.png",
      "./public/images/**/*",
    ],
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
