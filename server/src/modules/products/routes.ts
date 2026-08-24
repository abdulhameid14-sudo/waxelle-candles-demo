import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { requireAdmin } from "../../shared/guard.js";
import { ApiError, listEnvelope, parsePagination } from "../../shared/http.js";
import {
  addProductImage,
  createProduct,
  createProductVariant,
  deleteProduct,
  deleteProductImage,
  deleteProductVariant,
  getPublicProductBySlug,
  listAdminProducts,
  listPublicProducts,
  setProductLive,
  setProductStock,
  updateProduct,
  updateProductVariant,
} from "./service.js";

const category = z.enum(["coconut", "bouquets", "galaxy", "lotion", "novelty", "gifts"]);
const badge = z.enum(["best_seller", "new", "seasonal", "made_to_order"]);
const sort = z.enum(["featured", "price_asc", "price_desc", "newest"]);

const productInput = z.object({
  slug: z.string().min(1),
  name: z.string().min(1),
  category,
  price: z.number().int().nonnegative(),
  compareAtPrice: z.number().int().nonnegative().nullable().optional(),
  scentNotes: z.string(),
  description: z.string(),
  burnTimeHours: z.number().int().positive().nullable().optional(),
  stock: z.number().int().nonnegative(),
  badge: badge.nullable().optional(),
  sortWeight: z.number().int().optional(),
});

export function registerProductsRoutes(app: FastifyInstance) {
  const api = app.withTypeProvider<ZodTypeProvider>();

  api.get(
    "/products",
    { schema: { querystring: z.object({ category: category.optional(), sort: sort.optional(), page: z.string().optional(), per_page: z.string().optional() }) } },
    async (request) => {
      const pagination = parsePagination(request.query);
      const { rows, total } = await listPublicProducts({ category: request.query.category, sort: request.query.sort, pagination });
      return listEnvelope(rows, pagination, total);
    },
  );

  api.get("/products/:slug", { schema: { params: z.object({ slug: z.string() }) } }, async (request) => {
    const product = await getPublicProductBySlug(request.params.slug);
    return { data: product };
  });
}

export function registerProductsAdminRoutes(app: FastifyInstance) {
  const api = app.withTypeProvider<ZodTypeProvider>();
  api.addHook("onRequest", requireAdmin);

  api.get("/products", { schema: { querystring: z.object({ page: z.string().optional(), per_page: z.string().optional() }) } }, async (request) => {
    const pagination = parsePagination(request.query);
    const { rows, total } = await listAdminProducts(pagination);
    return listEnvelope(rows, pagination, total);
  });

  api.post("/products", { schema: { body: productInput } }, async (request, reply) => {
    const product = await createProduct(request.adminUser!.id, request.body);
    reply.status(201);
    return { data: product };
  });

  api.patch(
    "/products/:id",
    { schema: { params: z.object({ id: z.string() }), body: productInput.partial() } },
    async (request) => {
      const product = await updateProduct(request.adminUser!.id, request.params.id, request.body);
      return { data: product };
    },
  );

  api.delete("/products/:id", { schema: { params: z.object({ id: z.string() }) } }, async (request, reply) => {
    await deleteProduct(request.adminUser!.id, request.params.id);
    reply.status(204);
    return null;
  });

  api.patch(
    "/products/:id/live",
    { schema: { params: z.object({ id: z.string() }), body: z.object({ isLive: z.boolean() }) } },
    async (request) => {
      const product = await setProductLive(request.adminUser!.id, request.params.id, request.body.isLive);
      return { data: product };
    },
  );

  api.patch(
    "/products/:id/stock",
    { schema: { params: z.object({ id: z.string() }), body: z.object({ stock: z.number().int().nonnegative() }) } },
    async (request) => {
      const product = await setProductStock(request.adminUser!.id, request.params.id, request.body.stock);
      return { data: product };
    },
  );

  const variantInput = z.object({
    name: z.string().min(1),
    priceDelta: z.number().int().optional(),
    stock: z.number().int().nonnegative().optional(),
  });

  api.post(
    "/products/:id/variants",
    { schema: { params: z.object({ id: z.string() }), body: variantInput } },
    async (request, reply) => {
      const product = await createProductVariant(request.adminUser!.id, request.params.id, request.body);
      reply.status(201);
      return { data: product };
    },
  );

  api.patch(
    "/products/:id/variants/:variantId",
    { schema: { params: z.object({ id: z.string(), variantId: z.string() }), body: variantInput.partial() } },
    async (request) => {
      const product = await updateProductVariant(request.adminUser!.id, request.params.id, request.params.variantId, request.body);
      return { data: product };
    },
  );

  api.delete(
    "/products/:id/variants/:variantId",
    { schema: { params: z.object({ id: z.string(), variantId: z.string() }) } },
    async (request) => {
      const product = await deleteProductVariant(request.adminUser!.id, request.params.id, request.params.variantId);
      return { data: product };
    },
  );

  api.post("/products/:id/images", { schema: { params: z.object({ id: z.string() }) } }, async (request) => {
    const file = await request.file();
    if (!file) throw ApiError.badRequest("Attach an image file.");
    const buffer = await file.toBuffer();
    const image = await addProductImage(request.adminUser!.id, request.params.id, {
      buffer,
      filename: file.filename,
      mimetype: file.mimetype,
    });
    return { data: image };
  });

  api.delete(
    "/products/:id/images/:imageId",
    { schema: { params: z.object({ id: z.string(), imageId: z.string() }) } },
    async (request, reply) => {
      await deleteProductImage(request.adminUser!.id, request.params.id, request.params.imageId);
      reply.status(204);
      return null;
    },
  );
}
