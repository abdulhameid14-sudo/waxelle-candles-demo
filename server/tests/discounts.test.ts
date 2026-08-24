import type { FastifyInstance } from "fastify";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../src/shared/prisma.js";
import { resetDb } from "./setup.js";
import { seedProduct, seedSettings } from "./fixtures.js";
import { agent, makeApp } from "./helpers.js";

let app: FastifyInstance;

beforeEach(async () => {
  await resetDb();
  await seedSettings();
  app = await makeApp();
});

afterAll(async () => {
  await app?.close();
});

const customer = { name: "Test Buyer", email: "buyer@test.com", phone: "+201000000002", addressLine: "1 Test St", city: "Cairo", governorate: "Cairo" };

describe("discount edge cases", () => {
  it("rejects an expired code", async () => {
    await prisma.discount.create({ data: { code: "OLDCODE", type: "percent", value: 10, endsAt: new Date("2020-01-01") } });
    const product = await seedProduct();
    const res = await agent(app)
      .post("/api/cart/price")
      .send({ lines: [{ productId: product.id, qty: 1 }], code: "OLDCODE" });
    expect(res.status).toBe(422);
    expect(res.body.error.message).toMatch(/expired/i);
  });

  it("rejects a code below its minimum spend", async () => {
    await prisma.discount.create({ data: { code: "BIGSPEND", type: "percent", value: 10, minSpend: 500000 } });
    const product = await seedProduct({ price: 30000 });
    const res = await agent(app)
      .post("/api/cart/price")
      .send({ lines: [{ productId: product.id, qty: 1 }], code: "BIGSPEND" });
    expect(res.status).toBe(422);
  });

  it("accepts a min-spend code once the cart clears the threshold", async () => {
    await prisma.discount.create({ data: { code: "BIGSPEND2", type: "fixed", value: 5000, minSpend: 20000 } });
    const product = await seedProduct({ price: 30000 });
    const res = await agent(app)
      .post("/api/cart/price")
      .send({ lines: [{ productId: product.id, qty: 1 }], code: "BIGSPEND2" });
    expect(res.status).toBe(200);
    expect(res.body.data.discountTotal).toBe(5000);
  });

  it("rejects a first-order-only code for a returning customer", async () => {
    const product = await seedProduct({ price: 30000 });
    await prisma.discount.create({ data: { code: "FIRSTONLY", type: "percent", value: 10, firstOrderOnly: true } });

    // Place one order first so this email+phone is no longer "first order".
    await agent(app).post("/api/checkout").send({ lines: [{ productId: product.id, qty: 1 }], customer, paymentMethod: "instapay" });

    const res = await agent(app)
      .post("/api/cart/price")
      .send({ lines: [{ productId: product.id, qty: 1 }], code: "FIRSTONLY", email: customer.email, phone: customer.phone });
    expect(res.status).toBe(422);
  });

  it("accepts a first-order-only code for a genuinely new customer", async () => {
    const product = await seedProduct({ price: 30000 });
    await prisma.discount.create({ data: { code: "FIRSTONLY2", type: "percent", value: 10, firstOrderOnly: true } });
    const res = await agent(app)
      .post("/api/cart/price")
      .send({ lines: [{ productId: product.id, qty: 1 }], code: "FIRSTONLY2", email: "brandnew@test.com", phone: "+201099999999" });
    expect(res.status).toBe(200);
    expect(res.body.data.discountTotal).toBe(3000);
  });

  it("rejects a code once its usage limit is reached", async () => {
    await prisma.discount.create({ data: { code: "CAPPED", type: "percent", value: 10, usageLimit: 1, usedCount: 1 } });
    const product = await seedProduct();
    const res = await agent(app)
      .post("/api/cart/price")
      .send({ lines: [{ productId: product.id, qty: 1 }], code: "CAPPED" });
    expect(res.status).toBe(422);
  });

  it("increments usedCount exactly once per real checkout", async () => {
    const product = await seedProduct({ price: 30000, stock: 5 });
    await prisma.discount.create({ data: { code: "COUNTME", type: "percent", value: 10, usageLimit: 5, usedCount: 0 } });

    await agent(app)
      .post("/api/checkout")
      .send({ lines: [{ productId: product.id, qty: 1 }], code: "COUNTME", customer, paymentMethod: "instapay" });

    const discount = await prisma.discount.findUniqueOrThrow({ where: { code: "COUNTME" } });
    expect(discount.usedCount).toBe(1);
  });
});
