/**
 * Development seed: 3 categories, 12 products (EN + FA), 1 admin, 1 employee,
 * 2 customers, default settings. Idempotent: safe to run repeatedly
 * (`npm run db:seed`). Re-running resets seeded product fields and the seed
 * users' passwords/roles to the values below.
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

const connectionString =
  process.env.DATABASE_URL_UNPOOLED ?? process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!connectionString) throw new Error("No database URL. Run `neon env pull` first.");

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: withVerifiedSsl(connectionString) }) });

const BCRYPT_COST = 12; // brief §5

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value || value.length < 12) {
    throw new Error(`${name} must be set in .env.local (12+ characters) before seeding.`);
  }
  return value;
}

// ─── Categories ─────────────────────────────────────────────────────────────

const categories = [
  {
    slug: "cv-joints",
    sortOrder: 1,
    en: { name: "CV Joints", description: "Outer and inner constant-velocity joints, supplied as complete fitting kits." },
    fa: { name: "سرپلوس", description: "سرپلوس چرخ و گیربکس، به‌صورت کیت کامل نصب." },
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
    en: { name: "Tripods", description: "Tripod joints with needle-roller bearings for inner CV joints." },
    fa: { name: "سه‌شاخه", description: "سه‌شاخه پلوس با رولبرینگ سوزنی برای سرپلوس گیربکس." },
  },
] as const;

type CategorySlug = (typeof categories)[number]["slug"];

// ─── Products ───────────────────────────────────────────────────────────────

const CV_KIT_EN =
  "Complete kit: joint, boot, clamps, 90 g grease, snap ring and axle nut. IATF 16949 certified manufacturing.";
const CV_KIT_FA =
  "کیت کامل: سرپلوس، گردگیر، بست، گریس ۹۰ گرمی، خار و مهره سر پلوس. تولید با گواهی IATF 16949.";
const SHAFT_EN = "Complete drive shaft assembly with both joints, boots and clamps fitted. Pre-greased, ready to install.";
const SHAFT_FA = "پلوس کامل با هر دو سرپلوس، گردگیر و بست نصب‌شده. گریس‌کاری‌شده و آماده نصب.";
const TRIPOD_EN = "Tripod joint with needle-roller bearings and retaining clip. Supplied with boot and clamps.";
const TRIPOD_FA = "سه‌شاخه پلوس با رولبرینگ سوزنی و خار نگهدارنده، همراه با گردگیر و بست.";

type SeedProduct = {
  sku: string;
  slug: string;
  category: CategorySlug;
  en: string;
  fa: string;
  price: string;
  stock: number;
  featured?: boolean;
  specs: Prisma.InputJsonObject;
  fitment: { make: string; model: string; years: string }[];
};

const products: SeedProduct[] = [
  // CV joints
  {
    sku: "VX-CV-1001", slug: "outer-cv-joint-peugeot-405-abs", category: "cv-joints",
    en: "Outer CV Joint – Peugeot 405 / Pars (ABS)", fa: "سرپلوس چرخ پژو ۴۰۵ / پارس (ABS دار)",
    price: "18.50", stock: 420, featured: true,
    specs: { position: "outer", outerSplines: 22, innerSplines: 25, absTeeth: 29, sealDiameterMm: 56, threadSize: "M20x1.5" },
    fitment: [{ make: "Peugeot", model: "405", years: "1992–2020" }, { make: "IKCO", model: "Pars", years: "2001–2020" }],
  },
  {
    sku: "VX-CV-1002", slug: "outer-cv-joint-peugeot-206", category: "cv-joints",
    en: "Outer CV Joint – Peugeot 206", fa: "سرپلوس چرخ پژو ۲۰۶",
    price: "16.90", stock: 310, featured: true,
    specs: { position: "outer", outerSplines: 22, innerSplines: 25, absTeeth: 0, sealDiameterMm: 52, threadSize: "M20x1.5" },
    fitment: [{ make: "Peugeot", model: "206", years: "2001–2022" }],
  },
  {
    sku: "VX-CV-1003", slug: "outer-cv-joint-saipa-pride", category: "cv-joints",
    en: "Outer CV Joint – SAIPA Pride", fa: "سرپلوس چرخ پراید",
    price: "12.40", stock: 650,
    specs: { position: "outer", outerSplines: 23, innerSplines: 20, absTeeth: 0, sealDiameterMm: 50, threadSize: "M18x1.5" },
    fitment: [{ make: "SAIPA", model: "Pride", years: "1993–2020" }, { make: "SAIPA", model: "Tiba", years: "2009–2022" }],
  },
  {
    sku: "VX-CV-1004", slug: "outer-cv-joint-renault-logan", category: "cv-joints",
    en: "Outer CV Joint – Renault Logan (L90)", fa: "سرپلوس چرخ رنو L90",
    price: "17.80", stock: 8,
    specs: { position: "outer", outerSplines: 23, innerSplines: 21, absTeeth: 44, sealDiameterMm: 54, threadSize: "M20x1.5" },
    fitment: [{ make: "Renault", model: "Logan / Tondar 90", years: "2007–2022" }],
  },
  {
    sku: "VX-CV-2001", slug: "inner-cv-joint-ikco-samand", category: "cv-joints",
    en: "Inner CV Joint – IKCO Samand", fa: "سرپلوس گیربکس سمند",
    price: "21.60", stock: 190,
    specs: { position: "inner", outerSplines: 25, innerSplines: 25, absTeeth: 0, sealDiameterMm: 78, threadSize: "—" },
    fitment: [{ make: "IKCO", model: "Samand", years: "2002–2020" }, { make: "IKCO", model: "Soren", years: "2008–2020" }],
  },
  // Drive shafts
  {
    sku: "VX-DS-3001", slug: "drive-shaft-left-peugeot-405", category: "drive-shafts",
    en: "Drive Shaft Assembly, Left – Peugeot 405", fa: "پلوس کامل چپ پژو ۴۰۵",
    price: "64.00", stock: 75, featured: true,
    specs: { side: "left", lengthMm: 612, outerSplines: 22, innerSplines: 25, absTeeth: 29 },
    fitment: [{ make: "Peugeot", model: "405", years: "1992–2020" }, { make: "IKCO", model: "Pars", years: "2001–2020" }],
  },
  {
    sku: "VX-DS-3002", slug: "drive-shaft-right-peugeot-405", category: "drive-shafts",
    en: "Drive Shaft Assembly, Right – Peugeot 405", fa: "پلوس کامل راست پژو ۴۰۵",
    price: "72.00", stock: 60,
    specs: { side: "right", lengthMm: 918, outerSplines: 22, innerSplines: 25, absTeeth: 29 },
    fitment: [{ make: "Peugeot", model: "405", years: "1992–2020" }, { make: "IKCO", model: "Pars", years: "2001–2020" }],
  },
  {
    sku: "VX-DS-3003", slug: "drive-shaft-left-saipa-pride", category: "drive-shafts",
    en: "Drive Shaft Assembly, Left – SAIPA Pride", fa: "پلوس کامل چپ پراید",
    price: "48.50", stock: 0,
    specs: { side: "left", lengthMm: 585, outerSplines: 23, innerSplines: 20, absTeeth: 0 },
    fitment: [{ make: "SAIPA", model: "Pride", years: "1993–2020" }],
  },
  {
    sku: "VX-DS-3004", slug: "drive-shaft-right-renault-logan", category: "drive-shafts",
    en: "Drive Shaft Assembly, Right – Renault Logan (L90)", fa: "پلوس کامل راست رنو L90",
    price: "69.90", stock: 42,
    specs: { side: "right", lengthMm: 874, outerSplines: 23, innerSplines: 21, absTeeth: 44 },
    fitment: [{ make: "Renault", model: "Logan / Tondar 90", years: "2007–2022" }],
  },
  // Tripods
  {
    sku: "VX-TR-4001", slug: "tripod-joint-peugeot-405-samand", category: "tripods",
    en: "Tripod Joint – Peugeot 405 / Samand", fa: "سه‌شاخه پلوس پژو ۴۰۵ / سمند",
    price: "9.80", stock: 880, featured: true,
    specs: { splines: 25, rollerDiameterMm: 37, boreDiameterMm: 24 },
    fitment: [{ make: "Peugeot", model: "405", years: "1992–2020" }, { make: "IKCO", model: "Samand", years: "2002–2020" }],
  },
  {
    sku: "VX-TR-4002", slug: "tripod-joint-peugeot-206", category: "tripods",
    en: "Tripod Joint – Peugeot 206", fa: "سه‌شاخه پلوس پژو ۲۰۶",
    price: "9.20", stock: 540,
    specs: { splines: 25, rollerDiameterMm: 35, boreDiameterMm: 23 },
    fitment: [{ make: "Peugeot", model: "206", years: "2001–2022" }],
  },
  {
    sku: "VX-TR-4003", slug: "tripod-joint-saipa-pride", category: "tripods",
    en: "Tripod Joint – SAIPA Pride", fa: "سه‌شاخه پلوس پراید",
    price: "7.40", stock: 5,
    specs: { splines: 20, rollerDiameterMm: 33, boreDiameterMm: 21 },
    fitment: [{ make: "SAIPA", model: "Pride", years: "1993–2020" }],
  },
];

const descriptions: Record<CategorySlug, { en: string; fa: string }> = {
  "cv-joints": { en: CV_KIT_EN, fa: CV_KIT_FA },
  "drive-shafts": { en: SHAFT_EN, fa: SHAFT_FA },
  tripods: { en: TRIPOD_EN, fa: TRIPOD_FA },
};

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
  // Hash once per distinct password (bcrypt cost 12 is deliberately slow).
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
    const data = {
      slug: p.slug,
      name: p.en,
      description: descriptions[p.category].en,
      categoryId,
      specs: p.specs,
      fitment: p.fitment,
      certifications: ["IATF 16949"],
      price: p.price,
      currency: "USD",
      stock: p.stock,
      active: true,
      featured: p.featured ?? false,
    };
    const row = await db.product.upsert({ where: { sku: p.sku }, create: { sku: p.sku, ...data }, update: data });
    const fa = { name: p.fa, description: descriptions[p.category].fa };
    await db.productTranslation.upsert({
      where: { productId_locale: { productId: row.id, locale: Locale.fa } },
      create: { productId: row.id, locale: Locale.fa, ...fa },
      update: fa,
    });
  }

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
      const base = {
        userId: user.id,
        fullName: u.name,
        company: data.company,
        phone: data.phone,
        isDefault: true,
        line1: u.email === "buyer@vortex.test" ? "No. 12, Azadi St." : "No. 48, Chaharbagh Blvd.",
        city: u.email === "buyer@vortex.test" ? "Tehran" : "Isfahan",
        postalCode: u.email === "buyer@vortex.test" ? "1458889941" : "8174673111",
        country: "IR",
      };
      await db.address.createMany({ data: [{ ...base, type: "SHIPPING" }, { ...base, type: "BILLING" }] });
    }
  }

  // Settings: create defaults only; never overwrite values staff have edited.
  const settings: { key: string; value: Prisma.InputJsonValue }[] = [
    { key: "company", value: { legalName: "KaroVira Intl. P.S.", brand: "Vortex", email: "", phone: "", address: "" } },
    {
      key: "notifications",
      value: { staffEmails: (process.env.STAFF_NOTIFICATION_EMAILS ?? "").split(",").map((e) => e.trim()).filter(Boolean) },
    },
    { key: "commerce", value: { currency: "USD", taxRatePercent: 0, flatShipping: "0.00", lowStockThreshold: 10 } },
  ];
  for (const s of settings) {
    await db.setting.upsert({ where: { key: s.key }, create: s, update: {} });
  }

  const [cats, prods, people] = await Promise.all([db.category.count(), db.product.count(), db.user.count()]);
  process.stdout.write(`Seeded: ${cats} categories, ${prods} products, ${people} users.\n`);
}

main()
  .catch((error: unknown) => {
    process.stderr.write(`Seed failed: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
