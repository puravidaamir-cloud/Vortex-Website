# Vortex Website

Next.js e-commerce and B2B ordering platform for **Vortex** (KaroVira Intl. P.S.): CV joints, drive shafts and tripods. It replaces www.karovira.com.

> **Status: Phase 7 (Final polish & deploy) is in progress.** Phases 1 to 6 delivered the scaffold, brand system, Neon database, EN/FA i18n, auth with RBAC, the bilingual public site, cart and checkout, the Farsi admin portal with the real IRR catalog (22 items from the 1405/08/11 stock report), order and status emails, and the invoice and order-form PDFs. Phase 7 adds security headers, shared rate limiting, the legal pages, tests and Vercel deploy prep.

## Stack

| Concern | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Components, Server Actions, `cacheComponents`) |
| Language | TypeScript, strict mode |
| Styling | Tailwind CSS v4 (CSS-first `@theme` tokens) and shadcn/ui (`base-nova` style, built on Base UI) |
| Auth | Auth.js v5 (Credentials, bcrypt, JWT) *(Phase 2)* |
| Database | PostgreSQL on Neon, via Prisma *(Phase 2)* |
| Email / PDF | Resend and React Email; @react-pdf/renderer *(Phase 6)* |
| Storage | S3-compatible: R2 or S3 *(Phase 5)* |
| Validation | Zod, react-hook-form |
| i18n | next-intl: English and Farsi (RTL). `/account/*` and `/admin/*` are Farsi-only *(Phase 2)* |

## Getting started

Requirements: Node 20.9 or later (developed on Node 24) and npm.

```bash
npm install
cp .env.example .env.local   # fill in values as phases need them
npm run dev                  # http://localhost:3000
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Starts the dev server (Turbopack) |
| `npm run build` | Builds for production |
| `npm run lint` | Runs ESLint (`no-explicit-any` and `no-console` are errors) |
| `npm run typecheck` | Generates route types (`next typegen`), then runs `tsc --noEmit` |
| `npm run brand:generate` | Regenerates the brand SVGs and path data from `pdf-source/*.pdf` |

> The brief names pnpm. pnpm isn't installed on the development machine, so the project uses npm. To switch, run `corepack enable` then `pnpm import`.

## Database (Neon + Prisma 7)

The repo is linked to Neon project `flat-mud-30659305` (see `.neon`, which is gitignored). To get connection strings on a new machine:

```bash
npm i -g neon@latest && neon login
npm run env:pull        # writes DATABASE_URL / DATABASE_URL_UNPOOLED to .env.local
npm run db:deploy       # apply migrations
npm run db:seed         # needs SEED_*_PASSWORD in .env.local
```

| Script | What it does |
| --- | --- |
| `npm run db:migrate` | `prisma migrate dev`: creates and applies a migration after a schema edit |
| `npm run db:deploy` | `prisma migrate deploy`: applies pending migrations (CI and production) |
| `npm run db:seed` | Idempotent seed: 3 categories, 12 products (EN + FA), admin, employee and 2 customers |
| `npm run db:studio` | Opens Prisma Studio |

- **Prisma 7:** no URL in `schema.prisma`. The CLI reads the direct URL from `prisma.config.ts`. The app connects through the pooled URL using `@prisma/adapter-pg` (`lib/db`). The client is generated into `lib/generated/prisma` (gitignored; `postinstall` regenerates it). Import it as `import { db } from "@/lib/db"`.
- **i18n data:** base columns (`Product.name`, `Category.name`, …) are English. `ProductTranslation` and `CategoryTranslation` rows hold `fa`.
- **Seed logins:** `admin@vortex.test` (ADMIN), `staff@vortex.test` (EMPLOYEE), `buyer@vortex.test` and `buyer2@vortex.test` (CUSTOMER; `buyer2` is left unverified). Passwords are the `SEED_*_PASSWORD` values in your `.env.local`.

## Design system

Open **http://localhost:3000/design-system** in development. It returns 404 in production.

### Tokens (`app/globals.css`)

Tailwind v4 has no `tailwind.config.ts`. Brand tokens live in `@theme` in `app/globals.css` and produce utilities such as `bg-navy`, `text-brand-red` and `border-steel-200`.

| Token | Hex | Use |
| --- | --- | --- |
| `navy` / `navy-900` / `navy-700` | `#0B2545` / `#061529` / `#0F2F57` | Primary dark, panels, text |
| `brand-red` / `brand-red-600` | `#D32F2F` / `#B71C1C` | Primary call to action only (`<Button variant="cta">`) |
| `brand-blue` / `brand-blue-600` | `#1565C0` / `#0D47A1` | Links, focus ring |
| `steel` / `steel-200` | `#8A99A8` / `#D7DEE5` | Muted text on navy, borders |
| `paper` | `#F7F9FB` | Alternate light sections |
| `watermark` | `#BEB7B6` | Grey "V" watermark (decorative) |

Fonts: **Inter** for body text (`font-sans`) and **Barlow Condensed** for display text (`font-display`), both self-hosted through `next/font`.

shadcn's semantic variables (`--primary`, `--ring` and so on) are mapped onto these tokens. Wrap navy sections in `.surface-navy`: it sets white text and swaps the focus ring to a light blue so it stays visible on navy.

### Brand components (`components/brand`)

| Component | Source artwork |
| --- | --- |
| `Logo`, `LogoMark` | Vector paths lifted 1:1 from `VORTEX LOGO FINAL.pdf` |
| `VortexAccent` | Red and blue angled bands, at the same slant as the logo underline |
| `IATFBadge` | Clean vector redraw of the raster IATF 16949 stamp on the CV joint box |
| `CVJointLineArt` | White line-art joint from `CVJoint Box1.pdf`, cropped at the panel edge as printed |
| `PartIcon`, `PartIconGrid` | The six kit icons from the box side panel |
| `PatternBg` | Diagonal logo repeat from `plastic bag.pdf` (−45°, measured tile spacing) |
| `VWatermark` | Cropped grey "V" from the grease tube and box panels |

Static copies for emails, PDFs and OG images live in `public/brand/`: `logo.svg`, `logo-white.svg`, `logo-mark.svg`, `pattern.svg`, `line-art.svg` and `badge.svg`.

### Regenerating brand assets

`scripts/brand/pdf2svg.mjs` is a small PDF content-stream parser. It reads the vector paths out of the Illustrator PDFs, and `scripts/brand/generate.mjs` writes `components/brand/paths.ts`, `public/brand/*.svg` and `app/icon.svg`. Put the PDFs in `./pdf-source/` and run `npm run brand:generate`.

## Project structure

```
app/[locale]/   public site, EN (/) + FA (/fa): home, (auth) login/register/forgot/reset/verify, (marketing), (shop)
app/(portal)/   Farsi-only root layout: account (buyers), admin (staff)
app/api/auth/   Auth.js route handler
proxy.ts        RBAC for /account and /admin, then next-intl locale routing
i18n/           routing, request config, navigation helpers
messages/       en.json, fa.json
components/     ui (shadcn), brand, site, auth, portal
lib/            auth db email validation rate-limit (+ pdf audit s3 later), fonts.ts, logger.ts
prisma/         schema.prisma, migrations, seed.ts
emails/         React Email templates (branded layout, verify, reset)
public/brand/   optimised brand SVGs + logo-white.png for email
scripts/brand/  PDF to SVG brand asset pipeline, email PNG export
```

## Emails & PDFs (Phase 6)

- **Emails** go through Resend (`lib/email/send.ts`). Each send is logged in `NotificationLog` under an idempotency key, so it is sent at most once. The admin order page lists every email with its status and error, and failed ones get a **send again** button.
  - **Order placed:** a confirmation goes to the buyer in their language with the invoice PDF attached, and a Farsi notification goes to staff with the warehouse order-form PDF attached. Both are sent after the response (`after()`).
  - **Status change in admin:** a status-update email goes to the buyer.
  - **Contact form, email verification and password reset:** as in Phases 2 and 3.
- **PDFs** use `@react-pdf/renderer` with the Vazirmatn font (`lib/pdf`). react-pdf shapes Persian letters but lays words out left to right, so `PText` lays out Farsi right to left word by word and keeps Latin runs together.
  - Invoice: `/account/orders/[id]/invoice` (buyer) and `/admin/orders/[id]/invoice?lang=en|fa` (staff).
  - Order form: `/admin/orders/[id]/order-form` (staff, Farsi, no prices, pick boxes).
- **Test email:** Admin → تنظیمات (Settings) → ایمیل آزمایشی (Test email) sends a branded email with the latest invoice attached.
- **Resend setup:** set `RESEND_API_KEY` and `EMAIL_FROM`. With Resend's `onboarding@resend.dev` test sender, mail is only delivered to the Resend account owner's address. Verify a domain at resend.com/domains and send from an address on it to reach customers.
- **Without `RESEND_API_KEY` in development,** emails and their PDFs are written to `.emails/`.

## Admin portal (Phase 5, Farsi-only)

| Section | Who | What |
| --- | --- | --- |
| `/admin` | Employee, Admin | KPIs: pending orders, orders and revenue this month, active, low-stock and unpriced products, latest orders |
| `/admin/orders` | Employee, Admin | Queue filtered by status, search, detail. Status flow PENDING → CONFIRMED → PROCESSING → SHIPPED → DELIVERED, or CANCELLED (restocks). History from the audit log |
| `/admin/products` | Employee, Admin | Create and edit: SKU, slug, category, FA/EN names and descriptions, price, stock, active/featured, certifications, spec editor, fitment rows, image upload. Price history |
| `/admin/pricing` | Employee, Admin | Inline bulk prices, CSV import (`sku,price`) with preview, CSV export (UTF-8 with BOM for Excel) |
| `/admin/customers` | Admin | Search, detail (addresses, orders), deactivate/reactivate (signs the user out everywhere) |
| `/admin/settings` | Admin | Company details, staff notification emails, tax % and flat shipping (IRR) |

- **Auditing:** every price change writes `PriceHistory` and an `AuditLog` entry. Status changes, product edits, customer (de)activation and settings changes are audited too.
- **Caching:** product and price saves call `updateTag("catalog")`; settings saves call `updateTag("settings")`.
- **Prices:** currency is IRR. `Product.price` can be null ("price on request"), and unpriced products can't be ordered.
- **Images:** set `S3_*` in `.env.local` for R2 or S3. Without it, development uploads go to `public/uploads/` (gitignored), and production refuses uploads.
- **Catalog source:** `prisma/seed.ts` mirrors `pdf-source/موجودی ورتکس به تاریخ 1405.08.11.pdf`. Stock comes from the «کلی» column. Re-seeding never overwrites prices or stock edited in admin.

## Cart & checkout (Phase 4)

- **Cart:**
  - Buyers (CUSTOMER role) keep their cart in the database (`Cart`/`CartItem`).
  - Guests keep a browser-only cart (`localStorage`, no prices) that merges into the account at sign-in.
  - Staff accounts can't order.
- **Checkout (`/checkout`):**
  - Shipping and billing addresses are prefilled from the buyer's saved defaults, plus an optional PO number and notes.
  - Checkout is blocked while a cart line is unavailable or over stock.
- **Placing an order (`lib/orders/actions.ts`)** runs in one transaction:
  - re-prices from the database and refuses if the total changed since the page loaded;
  - decrements stock with conditional updates, so items can't be oversold;
  - snapshots SKU, name and price on each line;
  - numbers the order `VX-<year>-<seq>`;
  - empties the cart, saves the addresses as defaults and writes an `order.create` audit entry.
  - A repeat submit of the same checkout (`clientRequestId`) returns the existing order.
  - Orders are rate-limited to 10 per hour per buyer.
- **Buyer portal (Farsi):**
  - `/account` shows recent orders, `/account/orders` lists them all, and `/account/orders/[id]` shows the detail.
  - "Order again" refills the cart at today's prices.
- **Order emails and invoices** are Phase 6.

## Public site (Phase 3)

- **Pages:** `/`, `/products`, `/products/[slug]`, `/about`, `/quality` and `/contact`, in English and under `/fa`.
- **Catalog data:** `lib/catalog/queries.ts` holds `"use cache"` functions (`cacheLife("hours")`, tag `catalog`), so pages prerender. After editing products, call `updateTag("catalog")`, which Phase 5's admin will do.
- **Prices:** shown only to signed-in accounts. Guests get a sign-in link that returns them to the product.
- **Search:** matches part number, English name and Farsi name. Persian or Arabic-Indic digits and Arabic ي/ك are normalized (`lib/catalog/search.ts`). The filter form is a plain GET form.
- **Contact form:** emails staff (`Setting.notifications.staffEmails` or `STAFF_NOTIFICATION_EMAILS`) in Farsi, with reply-to set to the sender. It's rate-limited (5 per hour per IP) and has a honeypot field.
- **SEO:** per-page metadata with hreflang alternates, `/sitemap.xml`, `/robots.txt`, and Organization and Product JSON-LD.
- **Product images:** until uploads arrive in Phase 5, products show the packaging-style line art with the part number.

## Languages and auth (Phase 2)

- **Public site:** English at `/…`, Farsi (RTL, Vazirmatn) at `/fa/…`, with a language switcher in the header. next-intl remembers the last choice in a `NEXT_LOCALE` cookie.
- **Portals:** `/account` and `/admin` have their own root layout: always `lang="fa" dir="rtl"`, no switcher.
- **Auth:** Auth.js v5 Credentials, bcrypt cost 12, JWT sessions (7 days, rolling). Logins are rate-limited to 5 per 15 minutes per IP + email (in memory until Phase 7).
- **RBAC (`proxy.ts`):** signed-out visitors go to `/fa/login`. Customers can't open `/admin`. Staff (EMPLOYEE/ADMIN) always land on `/admin`. Pages re-check the role through `lib/auth/session.ts`.
- **Sessions:** the JWT is re-checked against the database every 5 minutes. A password reset or deactivation (`User.sessionVersion`, `User.active`) signs the user out everywhere.
- **Emails:** verification (24h) and password reset (1h, single use) are branded, in the user's language and logged in `NotificationLog`. Without `RESEND_API_KEY` in development they go to `.emails/`.

## Conventions

- Prefer Server Components. Use `"use client"` only on interactive leaf components.
- Never use `console.*`; use `lib/logger.ts`, which redacts secret-looking keys.
- Never use `any`.
- Every Server Action validates with Zod, then authenticates, then checks the role before it mutates anything.

## Security & hardening (Phase 7)

- **Headers** (`next.config.ts`): CSP, HSTS (production), `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP. The CSP is static with `'unsafe-inline'` scripts: nonces need fully dynamic rendering, and this app prerenders static shells (`cacheComponents`). Product images from `S3_PUBLIC_BASE_URL` are allowed in `img-src`.
- **Rate limits** (`lib/rate-limit`): sign-in, registration, email sends, token checks, the contact form and order creation. With `UPSTASH_REDIS_REST_URL`/`_TOKEN` (or the Vercel Marketplace's `KV_REST_API_*`) the limits are shared across serverless instances. Without them, each instance counts in memory.
- **Legal pages:** `/legal/terms`, `/legal/privacy`, `/legal/trademarks` in English and Farsi (`lib/legal/content.ts`). Have counsel review the text before launch.
- **Email logo:** attached inline (CID), so it shows in Gmail and Outlook without loading remote images.

## Tests

- `npm test`: Vitest unit tests (money math, en/fa message parity, Farsi PDF word order, rate limits, validation, order workflow).
- `npm run test:e2e`: Playwright smoke tests (auth, buyer order flow, admin bulk price update) against a dev server on :3300 with `EMAIL_OUTBOX=1`. They write to the database (and clean up), so run them against a development branch, not production. On Windows they use the installed Edge.

## Deploying to Vercel

1. Import the GitHub repository in Vercel (framework: Next.js; Node 24 from `package.json` `engines`).
2. Add the environment variables (Project → Settings → Environment Variables), for Production and Preview.
3. Deploy. The `vercel-build` script runs `prisma generate`, then `prisma migrate deploy` over the direct (unpooled) connection, then `next build`.
4. After adding a custom domain, set `NEXT_PUBLIC_SITE_URL` to it and redeploy (it is baked into the build). Without it, the site uses Vercel's production `*.vercel.app` domain.

## Environment variables

See `.env.example`. Each variable is annotated with the phase that starts using it.
