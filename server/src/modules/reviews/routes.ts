import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { requireAdmin } from "../../shared/guard.js";
import { listEnvelope, parsePagination } from "../../shared/http.js";
import { listApprovedReviews, listAdminReviews, moderateReview, submitReview } from "./service.js";

const submitBody = z.object({
  productId: z.string(),
  authorName: z.string().min(1).max(200),
  email: z.string().email(),
  rating: z.number().int().min(1).max(5),
  body: z.string().min(1).max(3000),
  photo: z.string().url().optional(),
  website: z.string().optional(), // honeypot field
});

export function registerReviewsRoutes(app: FastifyInstance) {
  const api = app.withTypeProvider<ZodTypeProvider>();

  api.get(
    "/reviews",
    { schema: { querystring: z.object({ product: z.string().optional(), page: z.string().optional(), per_page: z.string().optional() }) } },
    async (request) => {
      const pagination = parsePagination(request.query);
      const { rows, total } = await listApprovedReviews({ productId: request.query.product, pagination });
      return listEnvelope(rows, pagination, total);
    },
  );

  api.post(
    "/reviews",
    { config: { rateLimit: { max: 5, timeWindow: "10 minutes" } }, schema: { body: submitBody } },
    async (request, reply) => {
      const result = await submitReview({ ...request.body, honeypot: request.body.website });
      reply.status(201);
      return { data: result };
    },
  );
}

export function registerReviewsAdminRoutes(app: FastifyInstance) {
  const api = app.withTypeProvider<ZodTypeProvider>();
  api.addHook("onRequest", requireAdmin);

  api.get(
    "/reviews",
    { schema: { querystring: z.object({ status: z.enum(["pending", "approved", "rejected"]).optional(), page: z.string().optional(), per_page: z.string().optional() }) } },
    async (request) => {
      const pagination = parsePagination(request.query);
      const { rows, total } = await listAdminReviews({ status: request.query.status, pagination });
      return listEnvelope(rows, pagination, total);
    },
  );

  api.patch(
    "/reviews/:id",
    { schema: { params: z.object({ id: z.string() }), body: z.object({ decision: z.enum(["approve", "reject"]) }) } },
    async (request) => {
      const review = await moderateReview(request.adminUser!.id, request.params.id, request.body.decision);
      return { data: review };
    },
  );
}
