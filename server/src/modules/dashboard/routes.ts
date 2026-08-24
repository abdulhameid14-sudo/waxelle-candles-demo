import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { requireAdmin } from "../../shared/guard.js";
import { getDashboard } from "./service.js";

export function registerDashboardRoutes(app: FastifyInstance) {
  const api = app.withTypeProvider<ZodTypeProvider>();
  api.addHook("preHandler", requireAdmin);

  api.get("/dashboard", async () => {
    const data = await getDashboard();
    return { data };
  });
}
