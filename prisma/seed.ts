/**
 * Seed: the real Vortex catalog from the stock report
 * `pdf-source/موجودی ورتکس به تاریخ 1405.08.11.pdf` (22 items, stock from the
 * «کلی» column), categories, 1 admin, 1 employee, 2 customers, default settings.
 *
 * Idempotent (`npm run db:seed`). Products are matched by slug, so SKU changes
 * update the existing rows in place:
 *  - New products are created with their stock and NO price (staff set prices in /admin).
 *  - Re-running updates names, specs and categories, but never overwrites a
 *    price or stock level staff have since changed.
 *  - Products not in this list (e.g. the earlier placeholders) are deactivated,
 *    not deleted, because past orders reference them.
 *
 * Passwords come from SEED_ADMIN_PASSWORD / SEED_EMPLOYEE_PASSWORD /
 * SEED_CUSTOMER_PASSWORD in .env.local, never from source.
 */
import { existsSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { hash } from "bcryptjs";
import { withVerifiedSsl } from "../lib/db/url";
import { Locale, PrismaClient, Role, type Prisma } from "../lib/generated/prisma/client";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const connectionString = process.env.DATABASE_URL_UNPOOLED ?? process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!connectionString) throw new Error("No database URL. Run `neon env pull` first.");

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: withVerifiedSsl(connectionString) }) });

const BCRYPT_COST = 12; // brief §5
const CURRENCY = "IRR";

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value || value.length < 12) throw new Error(`${name} must be set in .env.local (12+ characters) before seeding.`);
  return value;
}

// ─── Categories ─────────────────────────────────────────────────────────────

const categories = [
  {
    slug: "cv-joints",
    sortOrder: 1,
    en: { name: "CV Joints", description: "Outer CV joints and inner joint housings for popular passenger cars." },
    fa: { name: "سرپلوس و مشعلی", description: "سرپلوس چرخ و مشعلی پلوس (سمت گیربکس) برای خودروهای سواری پرطرفدار." },
  },
  {
    slug: "drive-shafts",
    sortOrder: 2,
    en: { name: "Drive Shafts", description: "Complete drive shaft assemblies, pre-greased and ready to fit." },
    fa: { name: "پلوس کامل", description: "پلوس کامل مونتاژشده، گریس‌کاری‌شده و آماده نصب." },
  },
  {
    slug: "tripods",
    sortOrder: 3,
    en: { name: "Tripods", description: "Tripod joints by spline count and diameter." },
    fa: { name: "سه‌شاخه", description: "سه‌شاخه پلوس بر اساس تعداد خار و قطر." },
  },
  {
    slug: "brake-pads",
    sortOrder: 4,
    en: { name: "Brake Pads", description: "Front brake pads." },
    fa: { name: "لنت ترمز", description: "لنت ترمز جلو." },
  },
  {
    slug: "couplings",
    sortOrder: 5,
    en: { name: "Couplings", description: "Propeller shaft couplings." },
    fa: { name: "کوپلینگ گاردان", description: "کوپلینگ گاردان." },
  },
] as const;

type CategorySlug = (typeof categories)[number]["slug"];

// ─── Products (stock report 1405/08/11) ─────────────────────────────────────

const DESC = {
  outer: {
    en: "Outer CV joint kit: joint, boot, clamps, 90 g grease, snap ring and axle nut. IATF 16949 certified manufacturing.",
    fa: "کیت سرپلوس چرخ: سرپلوس، گردگیر، بست، گریس ۹۰ گرمی، خار و مهره سر پلوس. تولید با گواهی IATF 16949.",
  },
  inner: { en: "Inner CV joint housing (gearbox side).", fa: "مشعلی پلوس، سمت گیربکس." },
  tripod: { en: "Tripod joint for the inner CV joint.", fa: "سه‌شاخه پلوس برای سرپلوس سمت گیربکس." },
  pads: { en: "Front brake pads.", fa: "لنت ترمز جلو." },
  coupling: { en: "Propeller shaft coupling for the SAIPA Arisan pickup.", fa: "کوپلینگ گاردان برای وانت آریسان." },
} as const;

const PRIDE = { make: "SAIPA", model: "Pride", years: "" };
const TIBA = { make: "SAIPA", model: "Tiba", years: "" };
const P405 = { make: "Peugeot", model: "405", years: "" };
const P206 = { make: "Peugeot", model: "206", years: "" };
const SAMAND = { make: "IKCO", model: "Samand", years: "" };
const ARISAN = { make: "SAIPA", model: "Arisan", years: "" };

type SeedProduct = {
  sku: string;
  slug: string;
  category: CategorySlug;
  desc: keyof typeof DESC;
  en: string;
  fa: string;
  stock: number;
  featured?: boolean;
  certified?: boolean;
  specs: Prisma.InputJsonObject;
  fitment: { make: string; model: string; years: string }[];
};

const products: SeedProduct[] = [
  // Outer CV joints — سرپلوس (بیرونی)
  { sku: "101221001220", slug: "outer-cv-joint-pride-20", category: "cv-joints", desc: "outer", certified: true,
    en: "Outer CV Joint – Pride, 20 splines", fa: "سرپلوس (بیرونی) ۲۰ خار پراید", stock: 210,
    specs: { position: "outer", splines: 20 }, fitment: [PRIDE] },
  { sku: "401221001222MA", slug: "outer-cv-joint-405-22-abs", category: "cv-joints", desc: "outer", certified: true, featured: true,
    en: "Outer CV Joint – Peugeot 405, 22 splines, ABS", fa: "سرپلوس (بیرونی) ۲۲ خار وسط ABS پژو ۴۰۵", stock: 1070,
    specs: { position: "outer", splines: 22, abs: "yes" }, fitment: [P405] },
  // Inner CV joints — مشعلی پلوس (درونی)
  { sku: "101221002219A", slug: "inner-cv-joint-19-abs", category: "cv-joints", desc: "inner", certified: true,
    en: "Inner CV Joint, 19 splines, ABS", fa: "مشعلی پلوس (درونی) ۱۹ خار ABS", stock: 750,
    specs: { position: "inner", splines: 19, abs: "yes" }, fitment: [] },
  { sku: "101221002220A", slug: "inner-cv-joint-pride-20-abs", category: "cv-joints", desc: "inner", certified: true,
    en: "Inner CV Joint – Pride, 20 splines, ABS", fa: "مشعلی پلوس (درونی) ۲۰ خار ABS پراید", stock: 940,
    specs: { position: "inner", splines: 20, abs: "yes" }, fitment: [PRIDE] },
  { sku: "102221002220", slug: "inner-cv-joint-tiba-20-abs", category: "cv-joints", desc: "inner", certified: true, featured: true,
    en: "Inner CV Joint – Tiba, 20 splines, ABS", fa: "مشعلی پلوس (درونی) ۲۰ خار ABS تیبا", stock: 1510,
    specs: { position: "inner", splines: 20, abs: "yes" }, fitment: [TIBA] },
  { sku: "4042221002221L", slug: "inner-cv-joint-206-21-left", category: "cv-joints", desc: "inner", certified: true,
    en: "Inner CV Joint – Peugeot 206, 21 splines, left", fa: "مشعلی پلوس (درونی) پژو ۲۰۶ ۲۱ خار چپ", stock: 680,
    specs: { position: "inner", splines: 21, side: "left" }, fitment: [P206] },
  { sku: "4042221002221R", slug: "inner-cv-joint-206-21-right", category: "cv-joints", desc: "inner", certified: true,
    en: "Inner CV Joint – Peugeot 206, 21 splines, right", fa: "مشعلی پلوس (درونی) پژو ۲۰۶ ۲۱ خار راست", stock: 740,
    specs: { position: "inner", splines: 21, side: "right" }, fitment: [P206] },
  { sku: "40222100224L", slug: "inner-cv-joint-405-24-left", category: "cv-joints", desc: "inner", certified: true,
    en: "Inner CV Joint – Peugeot 405, 24 splines, left", fa: "مشعلی پلوس (درونی) پژو ۴۰۵ ۲۴ خار چپ", stock: 452,
    specs: { position: "inner", splines: 24, side: "left" }, fitment: [P405] },
  { sku: "402221002234L", slug: "inner-cv-joint-405-34-left", category: "cv-joints", desc: "inner", certified: true,
    en: "Inner CV Joint – Peugeot 405, 34 splines, left", fa: "مشعلی پلوس (درونی) پژو ۴۰۵ ۳۴ خار چپ", stock: 940,
    specs: { position: "inner", splines: 34, side: "left" }, fitment: [P405] },
  { sku: "402221002224R", slug: "inner-cv-joint-405-34-right", category: "cv-joints", desc: "inner", certified: true,
    en: "Inner CV Joint – Peugeot 405, 34 splines, right", fa: "مشعلی پلوس (درونی) پژو ۴۰۵ ۳۴ خار راست", stock: 840,
    specs: { position: "inner", splines: 34, side: "right" }, fitment: [P405] },
  { sku: "402221002234R", slug: "inner-cv-joint-samand-right", category: "cv-joints", desc: "inner", certified: true,
    en: "Inner CV Joint – Samand, right", fa: "مشعلی پلوس (درونی) سمند راست", stock: 914,
    specs: { position: "inner", side: "right" }, fitment: [SAMAND] },
  // Tripods — سه‌شاخه پلوس (spline count, diameter in mm)
  { sku: "101221012219A", slug: "tripod-pride-19-abs-29-2", category: "tripods", desc: "tripod", certified: true,
    en: "Tripod Joint – Pride, 19 splines, ABS, 29.2 mm", fa: "سه‌شاخه پلوس پراید ۱۹ خار ABS ‏۲۹٫۲", stock: 2306,
    specs: { splines: 19, abs: "yes", diameterMm: 29.2 }, fitment: [PRIDE] },
  { sku: "101221012220", slug: "tripod-pride-20-27-8", category: "tripods", desc: "tripod", certified: true, featured: true,
    en: "Tripod Joint – Pride, 20 splines, 27.8 mm", fa: "سه‌شاخه پلوس پراید ۲۰ خار ‏۲۷٫۸", stock: 7272,
    specs: { splines: 20, diameterMm: 27.8 }, fitment: [PRIDE] },
  { sku: "101221012220A", slug: "tripod-pride-20-abs-29-2", category: "tripods", desc: "tripod", certified: true,
    en: "Tripod Joint – Pride, 20 splines, ABS, 29.2 mm", fa: "سه‌شاخه پلوس پراید ۲۰ خار ABS ‏۲۹٫۲", stock: 2160,
    specs: { splines: 20, abs: "yes", diameterMm: 29.2 }, fitment: [PRIDE] },
  { sku: "4022210122221", slug: "tripod-405-22-32-5", category: "tripods", desc: "tripod", certified: true,
    en: "Tripod Joint – Peugeot 405, 22 splines, 32.5 mm", fa: "سه‌شاخه پلوس پژو ۴۰۵ ۲۲ خار ‏۳۲٫۵", stock: 2736,
    specs: { splines: 22, diameterMm: 32.5 }, fitment: [P405] },
  { sku: "4022210122241", slug: "tripod-405-24-35", category: "tripods", desc: "tripod", certified: true,
    en: "Tripod Joint – Peugeot 405, 24 splines, 35 mm", fa: "سه‌شاخه پلوس پژو ۴۰۵ ۲۴ خار ۳۵", stock: 360,
    specs: { splines: 24, diameterMm: 35 }, fitment: [P405] },
  { sku: "402221012224", slug: "tripod-405-24-34-4", category: "tripods", desc: "tripod", certified: true,
    en: "Tripod Joint – Peugeot 405, 24 splines, 34.4 mm", fa: "سه‌شاخه پلوس پژو ۴۰۵ ۲۴ خار ‏۳۴٫۴", stock: 72,
    specs: { splines: 24, diameterMm: 34.4 }, fitment: [P405] },
  { sku: "4022210122341", slug: "tripod-405-34-33", category: "tripods", desc: "tripod", certified: true,
    en: "Tripod Joint – Peugeot 405, 34 splines, 33 mm", fa: "سه‌شاخه پلوس پژو ۴۰۵ ۳۴ خار ۳۳", stock: 612,
    specs: { splines: 34, diameterMm: 33 }, fitment: [P405] },
  { sku: "402221012234", slug: "tripod-405-34-37-1", category: "tripods", desc: "tripod", certified: true,
    en: "Tripod Joint – Peugeot 405, 34 splines, 37.1 mm", fa: "سه‌شاخه پلوس پژو ۴۰۵ ۳۴ خار ‏۳۷٫۱", stock: 216,
    specs: { splines: 34, diameterMm: 37.1 }, fitment: [P405] },
  // Propeller shaft coupling — کوپلینگ گاردان
  { sku: "4022524522", slug: "propeller-shaft-coupling-arisan", category: "couplings", desc: "coupling",
    en: "Propeller Shaft Coupling – SAIPA Arisan", fa: "کوپلینگ گاردان آریسان", stock: 780,
    specs: {}, fitment: [ARISAN] },
  // Brake pads — لنت ترمز
  { sku: "VX-BP-6001", slug: "front-brake-pads-pride", category: "brake-pads", desc: "pads",
    en: "Front Brake Pads – Kia Pride", fa: "لنت ترمز جلو کیا پراید", stock: 920,
    specs: { position: "front" }, fitment: [PRIDE] },
  { sku: "VX-BP-6002", slug: "front-brake-pads-405", category: "brake-pads", desc: "pads", featured: true,
    en: "Front Brake Pads – Peugeot 405", fa: "لنت ترمز جلو پژو ۴۰۵", stock: 740,
    specs: { position: "front" }, fitment: [P405] },
];

// ─── Users ──────────────────────────────────────────────────────────────────

const users = [
  { email: "admin@vortex.test", name: "مدیر سیستم", role: Role.ADMIN, locale: Locale.fa, passwordEnv: "SEED_ADMIN_PASSWORD", verified: true },
  { email: "staff@vortex.test", name: "کارمند فروش", role: Role.EMPLOYEE, locale: Locale.fa, passwordEnv: "SEED_EMPLOYEE_PASSWORD", verified: true },
  {
    email: "buyer@vortex.test", name: "Reza Karimi", company: "Karimi Auto Parts", phone: "+98 21 5555 0101",
    role: Role.CUSTOMER, locale: Locale.fa, passwordEnv: "SEED_CUSTOMER_PASSWORD", verified: true,
  },
  {
    // Left unverified on purpose, to exercise the verify-email flow.
    email: "buyer2@vortex.test", name: "Sara Ahmadi", company: "Ahmadi Trading Co.", phone: "+98 31 5555 0202",
    role: Role.CUSTOMER, locale: Locale.en, passwordEnv: "SEED_CUSTOMER_PASSWORD", verified: false,
  },
] as const;

// ─── Run ────────────────────────────────────────────────────────────────────

async function main() {
  const hashes = new Map<string, string>();
  for (const u of users) {
    if (!hashes.has(u.passwordEnv)) hashes.set(u.passwordEnv, await hash(requireEnv(u.passwordEnv), BCRYPT_COST));
  }

  const categoryIds = new Map<CategorySlug, string>();
  for (const c of categories) {
    const row = await db.category.upsert({
      where: { slug: c.slug },
      create: { slug: c.slug, name: c.en.name, description: c.en.description, sortOrder: c.sortOrder },
      update: { name: c.en.name, description: c.en.description, sortOrder: c.sortOrder },
    });
    await db.categoryTranslation.upsert({
      where: { categoryId_locale: { categoryId: row.id, locale: Locale.fa } },
      create: { categoryId: row.id, locale: Locale.fa, ...c.fa },
      update: c.fa,
    });
    categoryIds.set(c.slug, row.id);
  }

  for (const p of products) {
    const categoryId = categoryIds.get(p.category);
    if (!categoryId) throw new Error(`Unknown category ${p.category}`);
    const descriptive = {
      slug: p.slug,
      name: p.en,
      description: DESC[p.desc].en,
      categoryId,
      specs: p.specs,
      fitment: p.fitment,
      certifications: p.certified ? ["IATF 16949"] : [],
      currency: CURRENCY,
      active: true,
      featured: p.featured ?? false,
    };
    const row = await db.product.upsert({
      // Matched by slug (stable), not sku, so a changed SKU renames the existing
      // row instead of creating a duplicate and retiring the old one.
      where: { slug: p.slug },
      // Price starts empty; stock from the report. Neither is touched on re-runs.
      create: { sku: p.sku, ...descriptive, price: null, stock: p.stock },
      update: { sku: p.sku, ...descriptive },
    });
    const fa = { name: p.fa, description: DESC[p.desc].fa };
    await db.productTranslation.upsert({
      where: { productId_locale: { productId: row.id, locale: Locale.fa } },
      create: { productId: row.id, locale: Locale.fa, ...fa },
      update: fa,
    });
  }

  // Retire anything not in the report (earlier placeholders). Kept for order history.
  const retired = await db.product.updateMany({
    where: { sku: { notIn: products.map((p) => p.sku) }, active: true },
    data: { active: false, featured: false },
  });

  for (const u of users) {
    const passwordHash = hashes.get(u.passwordEnv);
    if (!passwordHash) throw new Error(`No hash for ${u.passwordEnv}`);
    const data = {
      name: u.name,
      company: "company" in u ? u.company : null,
      phone: "phone" in u ? u.phone : null,
      role: u.role,
      locale: u.locale,
      passwordHash,
      active: true,
      emailVerified: u.verified ? new Date() : null,
    };
    const user = await db.user.upsert({ where: { email: u.email }, create: { email: u.email, ...data }, update: data });

    if (u.role === Role.CUSTOMER && (await db.address.count({ where: { userId: user.id } })) === 0) {
      const tehran = u.email === "buyer@vortex.test";
      const base = {
        userId: user.id,
        fullName: u.name,
        company: data.company,
        phone: data.phone,
        isDefault: true,
        line1: tehran ? "No. 12, Azadi St." : "No. 48, Chaharbagh Blvd.",
        city: tehran ? "Tehran" : "Isfahan",
        postalCode: tehran ? "1458889941" : "8174673111",
        country: "IR",
      };
      await db.address.createMany({ data: [{ ...base, type: "SHIPPING" }, { ...base, type: "BILLING" }] });
    }
  }

  // Settings: create defaults; never overwrite values staff have edited,
  // except moving the commerce currency to IRR (decided 2026-11-15).
  const settings: { key: string; value: Prisma.InputJsonObject }[] = [
    { key: "company", value: { legalName: "KaroVira Intl. P.S.", brand: "Vortex", email: "", phone: "", address: "" } },
    {
      key: "notifications",
      value: { staffEmails: (process.env.STAFF_NOTIFICATION_EMAILS ?? "").split(",").map((e) => e.trim()).filter(Boolean) },
    },
    { key: "commerce", value: { currency: CURRENCY, taxRatePercent: "0", flatShipping: "0" } },
  ];
  for (const s of settings) {
    const existing = await db.setting.findUnique({ where: { key: s.key } });
    if (!existing) await db.setting.create({ data: s });
    else if (s.key === "commerce") {
      const current = existing.value && typeof existing.value === "object" && !Array.isArray(existing.value) ? existing.value : {};
      await db.setting.update({ where: { key: s.key }, data: { value: { ...current, currency: CURRENCY } } });
    }
  }

  const [cats, active, people] = await Promise.all([db.category.count(), db.product.count({ where: { active: true } }), db.user.count()]);
  process.stdout.write(`Seeded: ${cats} categories, ${active} active products (${retired.count} retired), ${people} users.\n`);
}

main()
  .catch((error: unknown) => {
    process.stderr.write(`Seed failed: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
