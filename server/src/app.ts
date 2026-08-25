import path from "node:path";
import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import multipart from "@fastify/multipart";
import rateLimit from "@fastify/rate-limit";
import fastifyStatic from "@fastify/static";
import Fastify, { type FastifyError } from "fastify";
import { serializerCompiler, validatorCompiler, type ZodTypeProvider } from "fastify-type-provider-zod";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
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
import { registerSettingsPublicRoutes, registerSettingsRoutes } from "./modules/settings/routes.js";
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
  await app.register(fastifyStatic, {
    root: path.resolve(uploadsDir),
    prefix: "/uploads/",
    // Content type is trusted from the uploader's declared MIME at upload
    // time (validated against an allowlist, not the file's actual bytes —
    // see storage.ts) — nosniff stops a browser from re-interpreting a
    // served file as something other than its declared type based on its
    // content, closing the content-sniffing half of that gap.
    setHeaders: (res) => res.setHeader("X-Content-Type-Options", "nosniff"),
  });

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
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === "P2002") {
        const target = (error.meta?.target as string[] | undefined)?.join(", ");
        reply.status(409).send({
          error: {
            code: "conflict",
            message: target ? `That ${target} is already in use.` : "That already exists.",
            ...(target ? { field: target } : {}),
          },
        });
        return;
      }
      if (error.code === "P2034" || error.code === "P2028") {
        // Serializable-isolation write conflict / transaction API error — the
        // caller raced another request for the same row(s). Routes that can
        // hit this under real concurrency (checkout's stock/idempotency
        // paths) retry it themselves; this is the fallback for anywhere else
        // that doesn't, so it still reads as "try again," not a server fault.
        reply.status(503).send({ error: { code: "service_unavailable", message: "That's being updated by someone else right now — please try again." } });
        return;
      }
    }
    // Fastify's own errors (malformed JSON body, payload-too-large, etc.)
    // carry a real statusCode that isn't 429 — surface it instead of always
    // treating "not one of the cases above" as a server-side 500.
    const statusCode = (error as { statusCode?: number }).statusCode;
    if (typeof statusCode === "number" && statusCode >= 400 && statusCode < 500) {
      reply.status(statusCode).send({ error: { code: "bad_request", message: error.message || "That request couldn't be understood." } });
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
      registerSettingsPublicRoutes(api);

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
