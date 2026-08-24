import path from "node:path";
import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import multipart from "@fastify/multipart";
import rateLimit from "@fastify/rate-limit";
import fastifyStatic from "@fastify/static";
import Fastify, { type FastifyError } from "fastify";
import { serializerCompiler, validatorCompiler, type ZodTypeProvider } from "fastify-type-provider-zod";
import { ZodError } from "zod";
import { ApiError } from "./shared/http.js";

import { registerAdminAuthRoutes } from "./modules/auth/routes.js";
import { registerDashboardRoutes } from "./modules/dashboard/routes.js";
import { registerCollectionsRoutes } from "./modules/collections/routes.js";
import { registerProductsRoutes, registerProductsAdminRoutes } from "./modules/products/routes.js";
import { registerReviewsRoutes, registerReviewsAdminRoutes } from "./modules/reviews/routes.js";
import { registerCustomersRoutes } from "./modules/customers/routes.js";
import { registerDiscountsRoutes } from "./modules/discounts/routes.js";
import { registerEnquiriesRoutes, registerEnquiriesAdminRoutes } from "./modules/enquiries/routes.js";
import { registerQuizRoutes } from "./modules/quiz/routes.js";
import { registerNewsletterRoutes } from "./modules/newsletter/routes.js";
import { registerSettingsRoutes } from "./modules/settings/routes.js";
import { registerOrdersRoutes, registerOrdersAdminRoutes } from "./modules/orders/routes.js";

export async function buildApp() {
  const app = Fastify({ logger: process.env.NODE_ENV !== "test" }).withTypeProvider<ZodTypeProvider>();

  app.setValidatorCompiler(validatorCompiler);
  app.setSerializerCompiler(serializerCompiler);

  await app.register(cors, { origin: process.env.CORS_ORIGIN ?? "http://localhost:3000", credentials: true });
  await app.register(cookie, { secret: process.env.SESSION_SECRET ?? "dev-only-secret" });
  await app.register(multipart, { limits: { fileSize: 8 * 1024 * 1024 } });
  await app.register(rateLimit, { global: true, max: 300, timeWindow: "1 minute" });

  const uploadsDir = process.env.UPLOADS_DIR ?? "./uploads";
  await app.register(fastifyStatic, { root: path.resolve(uploadsDir), prefix: "/uploads/" });

  app.setErrorHandler((error: FastifyError | ApiError, request, reply) => {
    if (error instanceof ApiError) {
      reply.status(error.status).send(error.toJSON());
      return;
    }
    if (error instanceof ZodError) {
      const first = error.issues[0];
      reply.status(400).send({
        error: { code: "bad_request", message: first?.message ?? "Invalid request.", field: first?.path.join(".") },
      });
      return;
    }
    if (error.validation) {
      reply.status(400).send({ error: { code: "bad_request", message: error.message } });
      return;
    }
    if ((error as { statusCode?: number }).statusCode === 429) {
      reply.status(429).send({ error: { code: "rate_limited", message: "Too many requests — please slow down." } });
      return;
    }
    request.log.error(error);
    reply.status(500).send({ error: { code: "internal_error", message: "Something went wrong on our end." } });
  });

  app.get("/health", async () => ({ ok: true }));

  await app.register(
    async (api) => {
      registerCollectionsRoutes(api);
      registerProductsRoutes(api);
      registerReviewsRoutes(api);
      registerOrdersRoutes(api);
      registerEnquiriesRoutes(api);
      registerQuizRoutes(api);
      registerNewsletterRoutes(api);

      await api.register(
        async (admin) => {
          // /login is intentionally NOT inside the encapsulated sub-plugin
          // below — every other admin module calls addHook("preHandler",
          // requireAdmin) on its own instance, and Fastify hooks apply to
          // every route sharing that encapsulation context. Registering
          // each protected module in its own nested `.register()` keeps
          // that hook from leaking onto sibling modules (auth included).
          registerAdminAuthRoutes(admin);

          await admin.register(async (protectedApi) => registerDashboardRoutes(protectedApi));
          await admin.register(async (protectedApi) => registerCustomersRoutes(protectedApi));
          await admin.register(async (protectedApi) => registerDiscountsRoutes(protectedApi));
          await admin.register(async (protectedApi) => registerSettingsRoutes(protectedApi));
          await admin.register(async (protectedApi) => registerProductsAdminRoutes(protectedApi));
          await admin.register(async (protectedApi) => registerReviewsAdminRoutes(protectedApi));
          await admin.register(async (protectedApi) => registerEnquiriesAdminRoutes(protectedApi));
          await admin.register(async (protectedApi) => registerOrdersAdminRoutes(protectedApi));
        },
        { prefix: "/admin" },
      );
    },
    { prefix: "/api" },
  );

  return app;
}
