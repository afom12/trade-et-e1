/**
 * Adds the default Package Manager catalog (Free plus the standard 1/6/12-month
 * packages from lib/new-pkgcontroller/catalog.ts) to the development database.
 *
 * Same logic as Admin → Package Manager → "Add default billing options": only
 * missing packages are created, and existing ones (and their prices) are left
 * alone. Refuses to run unless .env.local points at a database different from
 * .env (production), so it can never write to production.
 *
 * Usage: npm run db:seed:dev-packages
 */
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";

const read = (file: string) => {
  const full = path.resolve(process.cwd(), file);
  return fs.existsSync(full) ? dotenv.parse(fs.readFileSync(full)) : {};
};
const shared = read(".env");
const local = read(".env.local");
const hostOf = (value?: string) => {
  try {
    return value ? new URL(value).hostname.replace(/-pooler(?=\.)/, "") : null;
  } catch {
    return null;
  }
};

const devHost = hostOf(local.DATABASE_URL);
if (!devHost || !local.DIRECT_URL) {
  console.error("Refusing to seed: DATABASE_URL and DIRECT_URL must be set in .env.local (the development database).");
  process.exit(1);
}
if ([shared.DATABASE_URL, shared.DIRECT_URL].some(value => hostOf(value) === devHost)) {
  console.error("Refusing to seed: .env.local points at the same database as .env (production).");
  process.exit(1);
}

// Point the app's Prisma client at the development database before it loads.
Object.assign(process.env, shared, local);

async function main() {
  const { default: prisma } = await import("../lib/prisma");
  const { withCatalogLock } = await import("../lib/new-pkgcontroller/locking");
  const { initialPlans } = await import("../lib/new-pkgcontroller/catalog");
  const { planSchema } = await import("../lib/new-pkgcontroller/policy");

  console.log(`Seeding default packages into development database: ${devHost}`);
  const created = await withCatalogLock(async tx => {
    const names: string[] = [];
    for (const data of initialPlans) {
      if (!(await tx.newPkgPlan.findUnique({ where: { slug: data.slug } }))) {
        await tx.newPkgPlan.create({ data: planSchema.parse(data) });
        names.push(data.slug);
      }
    }
    return names;
  });
  const total = await prisma.newPkgPlan.count({ where: { isActive: true } });
  console.log(created.length ? `Added ${created.length} packages: ${created.join(", ")}` : "All default packages already exist; nothing added.");
  console.log(`Active packages now: ${total}`);
  await prisma.$disconnect();
}

main().catch(error => {
  console.error(String(error).replace(/npg_[A-Za-z0-9]+/g, "***"));
  process.exit(1);
});
