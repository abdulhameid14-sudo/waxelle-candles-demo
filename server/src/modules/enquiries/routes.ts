import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { requireAdmin } from "../../shared/guard.js";
import { listEnvelope, parsePagination } from "../../shared/http.js";
import { listEnquiries, submitEnquiry, updateEnquiryStatus } from "./service.js";

const occasion = z.enum(["wedding", "birthday", "corporate", "other"]);
const status = z.enum(["new", "replied", "won", "lost"]);

export function registerEnquiriesRoutes(app: FastifyInstance) {
  const api = app.withTypeProvider<ZodTypeProvider>();

  api.post(
    "/enquiries",
    {
      config: { rateLimit: { max: 5, timeWindow: "10 minutes" } },
      schema: {
        body: z.object({
          name: z.string().min(1).max(200),
          email: z.string().email(),
          occasion,
          message: z.string().min(1).max(5000),
          quantity: z.number().int().positive().optional(),
        }),
      },
    },
    async (request, reply) => {
      const result = await submitEnquiry(request.body);
      reply.status(201);
      return { data: result };
    },
  );
}

export function registerEnquiriesAdminRoutes(app: FastifyInstance) {
  const api = app.withTypeProvider<ZodTypeProvider>();
  api.addHook("onRequest", requireAdmin);

  api.get("/enquiries", { schema: { querystring: z.object({ status: status.optional(), page: z.string().optional(), per_page: z.string().optional() }) } }, async (request) => {
    const pagination = parsePagination(request.query);
    const { rows, total } = await listEnquiries({ status: request.query.status, pagination });
    return listEnvelope(rows, pagination, total);
  });

  api.patch("/enquiries/:id", { schema: { params: z.object({ id: z.string() }), body: z.object({ status }) } }, async (request) => {
    const enquiry = await updateEnquiryStatus(request.adminUser!.id, request.params.id, request.body.status);
    return { data: enquiry };
  });
}
