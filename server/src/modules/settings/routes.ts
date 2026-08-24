import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { requireAdmin } from "../../shared/guard.js";
import { getPublicSettings, getSettings, updateSettings } from "./service.js";

const settingsInput = z.object({
  storeName: z.string().optional(),
  contactEmail: z.string().email().optional(),
  studioAddress: z.string().optional(),
  flatShipping: z.number().int().nonnegative().optional(),
  freeShippingThreshold: z.number().int().nonnegative().optional(),
  deliveryCairoDays: z.number().int().positive().optional(),
  deliveryDeltaDays: z.number().int().positive().optional(),
  deliveryUpperEgyptDays: z.number().int().positive().optional(),
  pourDays: z.array(z.string()).optional(),
  acceptingOrders: z.boolean().optional(),
  giftNoteEnabled: z.boolean().optional(),
  codEnabled: z.boolean().optional(),
  studioPickupEnabled: z.boolean().optional(),
  lowStockAlerts: z.boolean().optional(),
  codFee: z.number().int().nonnegative().optional(),
  lowStockThreshold: z.number().int().nonnegative().optional(),
});

/** Unauthenticated — mount this in the public route block, not behind requireAdmin. */
export function registerSettingsPublicRoutes(app: FastifyInstance) {
  app.get("/settings/public", async () => {
    const settings = await getPublicSettings();
    return { data: settings };
  });
}

export function registerSettingsRoutes(app: FastifyInstance) {
  const api = app.withTypeProvider<ZodTypeProvider>();
  api.addHook("preHandler", requireAdmin);

  api.get("/settings", async () => {
    const settings = await getSettings();
    return { data: settings };
  });

  api.patch("/settings", { schema: { body: settingsInput } }, async (request) => {
    const settings = await updateSettings(request.adminUser!.id, request.body);
    return { data: settings };
  });
}
