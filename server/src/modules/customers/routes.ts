import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { requireAdmin } from "../../shared/guard.js";
import { listEnvelope, parsePagination } from "../../shared/http.js";
import { customerStats, getCustomerWithOrders, listCustomers } from "./service.js";

const segment = z.enum(["new", "repeat", "vip", "wholesale"]);

export function registerCustomersRoutes(app: FastifyInstance) {
  const api = app.withTypeProvider<ZodTypeProvider>();
  api.addHook("preHandler", requireAdmin);

  api.get(
    "/customers",
    { schema: { querystring: z.object({ segment: segment.optional(), q: z.string().optional(), page: z.string().optional(), per_page: z.string().optional() }) } },
    async (request) => {
      const pagination = parsePagination(request.query);
      const { rows, total } = await listCustomers({ segment: request.query.segment, q: request.query.q, pagination });
      return listEnvelope(rows, pagination, total);
    },
  );

  api.get("/customers/stats", async () => {
    const stats = await customerStats();
    return { data: stats };
  });

  api.get("/customers/:id", { schema: { params: z.object({ id: z.string() }) } }, async (request) => {
    const customer = await getCustomerWithOrders(request.params.id);
    return { data: customer };
  });
}
