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

const customer = { name: "Test Buyer", email: "buyer@test.com", phone: "+201000000001", addressLine: "1 Test St", city: "Cairo", governorate: "Cairo" };

describe("cart pricing is server-authoritative", () => {
  it("ignores a client-supplied price and recomputes from the database", async () => {
    const product = await seedProduct({ price: 30000 });
    const res = await agent(app)
      .post("/api/cart/price")
      // A malicious client tries to smuggle a fake price/lineTotal in — the
      // schema doesn't even accept those fields, so this also proves the
      // request shape itself can't carry a price.
      .send({ lines: [{ productId: product.id, qty: 1, price: 1, lineTotal: 1 }] });

    expect(res.status).toBe(200);
    expect(res.body.data.lines[0].unitPrice).toBe(30000);
    expect(res.body.data.subtotal).toBe(30000);
  });
});

describe("stock", () => {
  it("rejects checkout when a line exceeds available stock", async () => {
    const product = await seedProduct({ stock: 1 });
    const res = await agent(app)
      .post("/api/checkout")
      .send({ lines: [{ productId: product.id, qty: 2 }], customer, paymentMethod: "instapay" });

    expect(res.status).toBe(422);
    expect(res.body.error.field).toBe("qty");

    const stillInStock = await prisma.product.findUniqueOrThrow({ where: { id: product.id } });
    expect(stillInStock.stock).toBe(1); // untouched — nothing decremented on a failed checkout
  });

  it("decrements stock on a successful checkout", async () => {
    const product = await seedProduct({ stock: 5 });
    const res = await agent(app)
      .post("/api/checkout")
      .send({ lines: [{ productId: product.id, qty: 2 }], customer, paymentMethod: "instapay" });

    expect(res.status).toBe(201);
    const updated = await prisma.product.findUniqueOrThrow({ where: { id: product.id } });
    expect(updated.stock).toBe(3);
  });
});

describe("shipping", () => {
  it("charges flat shipping under the free-shipping threshold", async () => {
    const product = await seedProduct({ price: 30000 });
    const res = await agent(app)
      .post("/api/cart/price")
      .send({ lines: [{ productId: product.id, qty: 1 }] });
    expect(res.body.data.shippingTotal).toBe(7000);
    expect(res.body.data.freeShippingGap).toBe(120000);
  });

  it("waives shipping at/above the free-shipping threshold", async () => {
    const product = await seedProduct({ price: 150000 });
    const res = await agent(app)
      .post("/api/cart/price")
      .send({ lines: [{ productId: product.id, qty: 1 }] });
    expect(res.body.data.shippingTotal).toBe(0);
    expect(res.body.data.freeShippingGap).toBe(0);
  });
});

describe("accepting_orders gate", () => {
  it("returns 503 from checkout when the store has orders paused", async () => {
    await seedSettings({ acceptingOrders: false });
    const product = await seedProduct();
    const res = await agent(app)
      .post("/api/checkout")
      .send({ lines: [{ productId: product.id, qty: 1 }], customer, paymentMethod: "instapay" });
    expect(res.status).toBe(503);
  });

  it("still allows browsing while orders are paused", async () => {
    await seedSettings({ acceptingOrders: false });
    await seedProduct();
    const res = await agent(app).get("/api/products");
    expect(res.status).toBe(200);
  });
});

describe("cash on delivery", () => {
  it("adds the COD handling fee when enabled", async () => {
    const product = await seedProduct({ price: 30000 });
    const res = await agent(app)
      .post("/api/checkout")
      .send({ lines: [{ productId: product.id, qty: 1 }], customer, paymentMethod: "cod" });
    expect(res.status).toBe(201);
    expect(res.body.data.codFee).toBe(2000);
    expect(res.body.data.total).toBe(30000 + 7000 + 2000);
  });

  it("rejects cash on delivery when disabled", async () => {
    await seedSettings({ codEnabled: false });
    const product = await seedProduct();
    const res = await agent(app)
      .post("/api/checkout")
      .send({ lines: [{ productId: product.id, qty: 1 }], customer, paymentMethod: "cod" });
    expect(res.status).toBe(400);
    expect(res.body.error.field).toBe("paymentMethod");
  });
});

describe("idempotent double-submit", () => {
  it("returns the same order for a repeated Idempotency-Key instead of creating a second one", async () => {
    const product = await seedProduct({ stock: 10 });
    const payload = { lines: [{ productId: product.id, qty: 1 }], customer, paymentMethod: "instapay" as const };

    const first = await agent(app).post("/api/checkout").set("Idempotency-Key", "dup-key-1").send(payload);
    const second = await agent(app).post("/api/checkout").set("Idempotency-Key", "dup-key-1").send(payload);

    expect(first.status).toBe(201);
    expect(second.body.data.id).toBe(first.body.data.id);

    const orderCount = await prisma.order.count();
    expect(orderCount).toBe(1);

    const stock = await prisma.product.findUniqueOrThrow({ where: { id: product.id } });
    expect(stock.stock).toBe(9); // decremented once, not twice
  });
});
