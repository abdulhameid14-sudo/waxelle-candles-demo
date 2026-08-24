// Point every Prisma import in the test run at the test database, before
// anything else in the app gets a chance to import the shared client against
// the dev one.
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
process.env.MAIL_DRIVER = "console";
process.env.NODE_ENV = "test";

import { beforeAll } from "vitest";
import { prisma } from "../src/shared/prisma.js";

const TABLES = [
  "AuditLog",
  "Session",
  "QuizResponse",
  "NewsletterSubscriber",
  "Enquiry",
  "Review",
  "OrderLine",
  "Order",
  "CollectionProduct",
  "Collection",
  "ProductVariant",
  "ProductImage",
  "Product",
  "Discount",
  "Customer",
  "AdminUser",
  "Settings",
];

export async function resetDb() {
  await prisma.$transaction(TABLES.map((t) => prisma.$executeRawUnsafe(`TRUNCATE TABLE "${t}" RESTART IDENTITY CASCADE`)));
}

beforeAll(async () => {
  await resetDb();
});
