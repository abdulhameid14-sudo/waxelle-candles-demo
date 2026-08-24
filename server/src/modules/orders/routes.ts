import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { requireAdmin } from "../../shared/guard.js";
import { listEnvelope, parsePagination } from "../../shared/http.js";
import { checkout } from "./checkout.js";
import { priceCart } from "./pricing.js";
import { formatEgp } from "../../shared/money.js";
import {
  getAdminOrder,
  getPublicOrder,
  listAdminOrders,
  ordersToCsv,
  packingSlipHtml,
  updateOrderStatus,
} from "./service.js";

const cartLine = z.object({ productId: z.string(), variantId: z.string().optional(), qty: z.number().int().positive() });
const paymentMethod = z.enum(["cod", "card", "instapay"]);

const priceBody = z.object({
  lines: z.array(cartLine).min(1),
  code: z.string().max(50).optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  paymentMethod: paymentMethod.optional(),
});

const checkoutBody = z.object({
  lines: z.array(cartLine).min(1),
  code: z.string().max(50).optional(),
  customer: z.object({
    name: z.string().min(1).max(200),
    email: z.string().email(),
    phone: z.string().min(6).max(30),
    addressLine: z.string().min(1).max(300),
    city: z.string().min(1).max(100),
    governorate: z.string().min(1).max(100),
  }),
  paymentMethod,
  giftNote: z.string().max(500).optional(),
  isGift: z.boolean().optional(),
});

export function registerOrdersRoutes(app: FastifyInstance) {
  const api = app.withTypeProvider<ZodTypeProvider>();

  api.post("/cart/price", { schema: { body: priceBody } }, async (request) => {
    const priced = await priceCart(request.body.lines, {
      code: request.body.code,
      email: request.body.email,
      phone: request.body.phone,
      paymentMethod: request.body.paymentMethod,
    });
    return {
      data: {
        ...priced,
        subtotalFormatted: formatEgp(priced.subtotal),
        shippingFormatted: formatEgp(priced.shippingTotal),
        discountFormatted: formatEgp(priced.discountTotal),
        totalFormatted: formatEgp(priced.total),
        freeShippingGapFormatted: priced.freeShippingGap > 0 ? formatEgp(priced.freeShippingGap) : null,
      },
    };
  });

  api.post(
    "/checkout",
    { config: { rateLimit: { max: 10, timeWindow: "10 minutes" } }, schema: { body: checkoutBody } },
    async (request, reply) => {
      const idempotencyKey = request.headers["idempotency-key"] as string | undefined;
      const order = await checkout({ ...request.body, idempotencyKey });
      reply.status(201);
      return { data: order };
    },
  );

  api.get(
    "/orders/:orderNumber",
    {
      // Order numbers are sequential/guessable; without a tight per-route
      // limit this endpoint is brute-forceable for the phone number at the
      // shared global rate (300 req/min) instead of a login-like budget.
      config: { rateLimit: { max: 10, timeWindow: "10 minutes" } },
      schema: { params: z.object({ orderNumber: z.string() }), querystring: z.object({ phone: z.string() }) },
    },
    async (request) => {
      const order = await getPublicOrder(request.params.orderNumber, request.query.phone);
      return { data: order };
    },
  );
}

const statusEnum = z.enum(["pending", "packed", "shipped", "delivered", "cancelled", "refunded"]);

export function registerOrdersAdminRoutes(app: FastifyInstance) {
  const api = app.withTypeProvider<ZodTypeProvider>();
  api.addHook("onRequest", requireAdmin);

  api.get(
    "/orders",
    { schema: { querystring: z.object({ status: statusEnum.optional(), q: z.string().optional(), page: z.string().optional(), per_page: z.string().optional() }) } },
    async (request) => {
      const pagination = parsePagination(request.query);
      const { rows, total } = await listAdminOrders({ status: request.query.status, q: request.query.q, pagination });
      return listEnvelope(rows, pagination, total);
    },
  );

  api.get("/orders.csv", { schema: { querystring: z.object({ status: statusEnum.optional(), q: z.string().optional() }) } }, async (request, reply) => {
    const csv = await ordersToCsv({ status: request.query.status, q: request.query.q });
    reply.header("Content-Type", "text/csv").header("Content-Disposition", "attachment; filename=orders.csv");
    return csv;
  });

  api.get("/orders/:id", { schema: { params: z.object({ id: z.string() }) } }, async (request) => {
    const order = await getAdminOrder(request.params.id);
    return { data: order };
  });

  api.get("/orders/:id/packing-slip", { schema: { params: z.object({ id: z.string() }) } }, async (request, reply) => {
    const order = await getAdminOrder(request.params.id);
    reply.header("Content-Type", "text/html");
    return packingSlipHtml(order);
  });

  api.patch(
    "/orders/:id/status",
    { schema: { params: z.object({ id: z.string() }), body: z.object({ status: statusEnum }) } },
    async (request) => {
      const order = await updateOrderStatus(request.adminUser!.id, request.params.id, request.body.status);
      return { data: order };
    },
  );
}
