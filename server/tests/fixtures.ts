import argon2 from "argon2";
import { prisma } from "../src/shared/prisma.js";

export async function seedSettings(overrides: Partial<{ acceptingOrders: boolean; codEnabled: boolean }> = {}) {
  return prisma.settings.upsert({
    where: { id: 1 },
    create: {
      id: 1,
      storeName: "Waxelle by Mahy",
      contactEmail: "hello@waxelle.com",
      studioAddress: "Sheikh Zayed, Giza",
      flatShipping: 7000,
      freeShippingThreshold: 150000,
      deliveryCairoDays: 2,
      deliveryDeltaDays: 3,
      deliveryUpperEgyptDays: 4,
      pourDays: ["tuesday", "thursday"],
      acceptingOrders: true,
      giftNoteEnabled: true,
      codEnabled: true,
      studioPickupEnabled: false,
      lowStockAlerts: true,
      codFee: 2000,
      lowStockThreshold: 5,
      ...overrides,
    },
    update: overrides,
  });
}

export async function seedAdmin(email = "mahy@waxelle.com", password = "waxelle-admin-dev") {
  return prisma.adminUser.upsert({
    where: { email },
    create: { email, passwordHash: await argon2.hash(password), name: "Mahy" },
    update: {},
  });
}

export async function seedProduct(overrides: Partial<{ slug: string; name: string; price: number; stock: number; isLive: boolean }> = {}) {
  const slug = overrides.slug ?? "test-candle";
  return prisma.product.create({
    data: {
      slug,
      name: overrides.name ?? "Test Candle",
      category: "novelty",
      price: overrides.price ?? 30000,
      scentNotes: "Test notes",
      description: "A candle used in tests.",
      stock: overrides.stock ?? 10,
      isLive: overrides.isLive ?? true,
    },
  });
}
