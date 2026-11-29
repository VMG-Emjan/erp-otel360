import { PrismaClient } from "@prisma/client";
import { clearDemo, seedDemo } from "../src/lib/seed";

const prisma = new PrismaClient();

clearDemo(prisma)
  .then(() => seedDemo(prisma))
  .then(() => console.log("Otel360 demo verisi hazır."))
  .finally(() => prisma.$disconnect());
