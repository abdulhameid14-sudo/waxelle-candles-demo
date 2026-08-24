import type { FastifyInstance } from "fastify";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "../src/shared/prisma.js";
import { resetDb } from "./setup.js";
import { seedAdmin, seedProduct, seedSettings } from "./fixtures.js";
import { agent, makeApp } from "./helpers.js";

let app: FastifyInstance;

beforeEach(async () => {
  await resetDb();
  await seedSettings();
  await seedAdmin();
  app = await makeApp();
});

afterAll(async () => {
  await app?.close();
});

async function loginCookie() {
  const res = await agent(app).post("/api/admin/login").send({ email: "mahy@waxelle.com", password: "waxelle-admin-dev" });
  const cookie = res.headers["set-cookie"];
  return Array.isArray(cookie) ? cookie[0] : cookie;
}

describe("review moderation gate", () => {
  it("never returns a pending review from the public endpoint", async () => {
    const product = await seedProduct();
    await prisma.review.create({
      data: { productId: product.id, authorName: "Someone", email: "a@b.com", rating: 5, body: "Great!", status: "pending" },
    });

    const res = await agent(app).get(`/api/reviews?product=${product.id}`);
    expect(res.body.data).toHaveLength(0);
  });

  it("returns a review once an admin approves it, and recomputes the rating", async () => {
    const product = await seedProduct();
    const review = await prisma.review.create({
      data: { productId: product.id, authorName: "Someone", email: "a@b.com", rating: 4, body: "Nice.", status: "pending" },
    });

    const cookie = await loginCookie();
    const approve = await agent(app).patch(`/api/admin/reviews/${review.id}`).set("Cookie", cookie).send({ decision: "approve" });
    expect(approve.status).toBe(200);

    const publicList = await agent(app).get(`/api/reviews?product=${product.id}`);
    expect(publicList.body.data).toHaveLength(1);

    const productAfter = await prisma.product.findUniqueOrThrow({ where: { id: product.id } });
    expect(productAfter.ratingAverage).toBe(4);
    expect(productAfter.ratingCount).toBe(1);
  });

  it("a rejected review never appears publicly", async () => {
    const product = await seedProduct();
    const review = await prisma.review.create({
      data: { productId: product.id, authorName: "Someone", email: "a@b.com", rating: 1, body: "Meh.", status: "pending" },
    });
    const cookie = await loginCookie();
    await agent(app).patch(`/api/admin/reviews/${review.id}`).set("Cookie", cookie).send({ decision: "reject" });

    const publicList = await agent(app).get(`/api/reviews?product=${product.id}`);
    expect(publicList.body.data).toHaveLength(0);
  });

  it("rejects unauthenticated moderation attempts", async () => {
    const product = await seedProduct();
    const review = await prisma.review.create({
      data: { productId: product.id, authorName: "Someone", email: "a@b.com", rating: 5, body: "Nice.", status: "pending" },
    });
    const res = await agent(app).patch(`/api/admin/reviews/${review.id}`).send({ decision: "approve" });
    expect(res.status).toBe(401);
  });
});
