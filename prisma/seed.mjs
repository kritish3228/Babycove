import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client";

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL must be configured before running the seed.");
}

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString }),
});

try {
  await prisma.market.upsert({
    where: { code: "NP" },
    create: {
      code: "NP",
      currency: "NPR",
      locale: "en-NP",
      phonePrefix: "+977",
    },
    update: {
      currency: "NPR",
      locale: "en-NP",
      phonePrefix: "+977",
      isActive: true,
    },
  });

  await prisma.market.upsert({
    where: { code: "IN" },
    create: {
      code: "IN",
      currency: "INR",
      locale: "en-IN",
      phonePrefix: "+91",
    },
    update: {
      currency: "INR",
      locale: "en-IN",
      phonePrefix: "+91",
      isActive: true,
    },
  });

  const categories = [
    ["baby-care", "Baby Care", "Everyday care and essentials for babies."],
    ["baby-clothing", "Baby Clothing", "Clothing and accessories for babies."],
    ["baby-feeding", "Baby Feeding", "Feeding essentials for babies and caregivers."],
    ["baby-bath-hygiene", "Baby Bath & Hygiene", "Bathing and hygiene essentials for babies."],
    ["maternity-care", "Maternity Care", "Care essentials for pregnancy and postpartum."],
    ["skincare", "Skincare", "Skincare essentials for everyday routines."],
    ["beauty-personal-care", "Beauty & Personal Care", "Beauty and personal care essentials."],
    ["everyday-essentials", "Everyday Essentials", "Useful essentials for home and family."],
  ];

  for (const [slug, name, description] of categories) {
    await prisma.category.upsert({
      where: { slug },
      create: { slug, name, description },
      update: { name, description },
    });
  }
} finally {
  await prisma.$disconnect();
}
