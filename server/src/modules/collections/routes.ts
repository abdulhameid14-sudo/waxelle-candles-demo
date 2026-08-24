import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { getCollectionBySlug, listCollections } from "./service.js";

export function registerCollectionsRoutes(app: FastifyInstance) {
  const api = app.withTypeProvider<ZodTypeProvider>();

  api.get("/collections", async () => {
    const collections = await listCollections();
    return { data: collections };
  });

  api.get("/collections/:slug", { schema: { params: z.object({ slug: z.string() }) } }, async (request) => {
    const collection = await getCollectionBySlug(request.params.slug);
    return { data: collection };
  });
}
