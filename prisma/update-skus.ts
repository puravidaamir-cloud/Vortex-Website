/**
 * One-off: rename product SKUs to the supplier codes from price list 1405.08.23.
 *
 * Touches ONLY `Product.sku`, matched by slug. It never changes prices, stock,
 * names, users, settings or categories, so it is safe to run on production.
 *
 *   npm run db:update-skus            dry run: prints old -> new, writes nothing
 *   npm run db:update-skus -- --apply  writes the changes in one transaction
 *
 * Refuses to apply if a slug is missing or a target SKU is already used by a
 * different product (SKUs are unique), so it can never leave a half-done result.
 * After applying, save any product once in Admin -> Products (or redeploy) so the
 * cached storefront pages refresh.
 */
import { existsSync } from "node:fs";
import { PrismaPg } from "@prisma/adapter-pg";
import { withVerifiedSsl } from "../lib/db/url";
import { PrismaClient } from "../lib/generated/prisma/client";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const connectionString = process.env.DATABASE_URL_UNPOOLED ?? process.env.DIRECT_URL ?? process.env.DATABASE_URL;
if (!connectionString) throw new Error("No database URL. Run `neon env pull` first.");

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: withVerifiedSsl(connectionString) }) });

/** slug -> supplier code (کد کالا). Brake pads are intentionally absent: they keep VX-BP-6001 / VX-BP-6002. */
const SKUS: Record<string, string> = {
  "outer-cv-joint-pride-20": "101221001220",
  "outer-cv-joint-405-22-abs": "401221001222MA",
  "inner-cv-joint-19-abs": "101221002219A",
  "inner-cv-joint-pride-20-abs": "101221002220A",
  "inner-cv-joint-tiba-20-abs": "102221002220",
  "inner-cv-joint-206-21-left": "4042221002221L",
  "inner-cv-joint-206-21-right": "4042221002221R",
  "inner-cv-joint-405-24-left": "40222100224L",
  "inner-cv-joint-405-34-left": "402221002234L",
  "inner-cv-joint-405-34-right": "402221002224R",
  "inner-cv-joint-samand-right": "402221002234R",
  "tripod-pride-19-abs-29-2": "101221012219A",
  "tripod-pride-20-27-8": "101221012220",
  "tripod-pride-20-abs-29-2": "101221012220A",
  "tripod-405-22-32-5": "4022210122221",
  "tripod-405-24-35": "4022210122241",
  "tripod-405-24-34-4": "402221012224",
  "tripod-405-34-33": "4022210122341",
  "tripod-405-34-37-1": "402221012234",
  "propeller-shaft-coupling-arisan": "4022524522",
};

async function main() {
  const apply = process.argv.includes("--apply");
  const slugs = Object.keys(SKUS);

  const targets = new Set(Object.values(SKUS));
  if (targets.size !== slugs.length) throw new Error("The SKU map in this script contains a duplicate code.");

  const rows = await db.product.findMany({
    where: { OR: [{ slug: { in: slugs } }, { sku: { in: [...targets] } }] },
    select: { id: true, slug: true, sku: true, price: true, stock: true },
  });
  const bySlug = new Map(rows.map((r) => [r.slug, r]));

  const problems: string[] = [];
  const plan: { id: string; slug: string; from: string; to: string }[] = [];
  let unchanged = 0;

  for (const slug of slugs) {
    const to = SKUS[slug]!;
    const row = bySlug.get(slug);
    if (!row) {
      problems.push(`MISSING   ${slug}: no product with this slug in this database`);
      continue;
    }
    if (row.sku === to) {
      unchanged += 1;
      continue;
    }
    const holder = rows.find((r) => r.sku === to && r.slug !== slug);
    if (holder) {
      problems.push(`CONFLICT  ${slug}: target ${to} is already used by "${holder.slug}"`);
      continue;
    }
    plan.push({ id: row.id, slug, from: row.sku, to });
  }

  const pad = Math.max(...slugs.map((s) => s.length));
  process.stdout.write(`Database: ${new URL(connectionString!).host}\n\n`);
  for (const p of plan) process.stdout.write(`  ${p.slug.padEnd(pad)}  ${p.from.padEnd(14)} -> ${p.to}\n`);
  process.stdout.write(`\n${plan.length} to change, ${unchanged} already correct, ${problems.length} problem(s).\n`);
  for (const m of problems) process.stdout.write(`  ${m}\n`);

  if (problems.length) {
    process.exitCode = 1;
    process.stdout.write("\nNothing was written. Fix the problems above first.\n");
    return;
  }
  if (!apply) {
    process.stdout.write("\nDry run only. Re-run with `-- --apply` to write these changes.\n");
    return;
  }
  if (!plan.length) {
    process.stdout.write("\nNothing to do.\n");
    return;
  }

  await db.$transaction(plan.map((p) => db.product.update({ where: { id: p.id }, data: { sku: p.to }, select: { id: true } })));
  process.stdout.write(`\nUpdated ${plan.length} SKU(s). Prices and stock were not touched.\n`);
  process.stdout.write("Now save any product once in Admin -> Products (or redeploy on Vercel) to refresh the cached storefront.\n");
}

main()
  .catch((error: unknown) => {
    process.stderr.write(`Failed: ${error instanceof Error ? error.message : String(error)}\n`);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
