import { PrismaClient } from "@prisma/client";
import { DEFAULT_JOB_CATEGORIES } from "../src/lib/default-categories";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding CareerHub job categories...");
  for (const cat of DEFAULT_JOB_CATEGORIES) {
    await prisma.jobCategory.upsert({
      where: { slug: cat.slug },
      update: { name: cat.name, description: cat.description, icon: cat.icon },
      create: cat,
    });
  }
  const total = await prisma.jobCategory.count();
  console.log(`Done! ${total} job categories are now available in PostgreSQL.`);
}

main()
  .catch((err) => {
    console.error("Failed to seed job categories:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
