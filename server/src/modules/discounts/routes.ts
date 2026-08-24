import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { requireAdmin } from "../../shared/guard.js";
import { listEnvelope, parsePagination } from "../../shared/http.js";
import { createDiscount, deleteDiscount, listDiscounts, updateDiscount } from "./service.js";

const discountType = z.enum(["percent", "fixed", "free_shipping", "gift_with_order"]);

const discountInput = z.object({
  code: z.string().min(2),
  type: discountType,
  value: z.number().int().nonnegative(),
  startsAt: z.coerce.date().nullable().optional(),
  endsAt: z.coerce.date().nullable().optional(),
  minSpend: z.number().int().nonnegative().nullable().optional(),
  firstOrderOnly: z.boolean().optional(),
  usageLimit: z.number().int().positive().nullable().optional(),
  disabled: z.boolean().optional(),
});

export function registerDiscountsRoutes(app: FastifyInstance) {
  const api = app.withTypeProvider<ZodTypeProvider>();
  api.addHook("onRequest", requireAdmin);

  api.get("/discounts", { schema: { querystring: z.object({ page: z.string().optional(), per_page: z.string().optional() }) } }, async (request) => {
    const pagination = parsePagination(request.query);
    const { rows, total } = await listDiscounts(pagination);
    return listEnvelope(rows, pagination, total);
  });

  api.post("/discounts", { schema: { body: discountInput } }, async (request, reply) => {
    const discount = await createDiscount(request.adminUser!.id, request.body);
    reply.status(201);
    return { data: discount };
  });

  api.patch("/discounts/:id", { schema: { params: z.object({ id: z.string() }), body: discountInput.partial() } }, async (request) => {
    const discount = await updateDiscount(request.adminUser!.id, request.params.id, request.body);
    return { data: discount };
  });

  api.delete("/discounts/:id", { schema: { params: z.object({ id: z.string() }) } }, async (request, reply) => {
    await deleteDiscount(request.adminUser!.id, request.params.id);
    reply.status(204);
    return null;
  });
}
