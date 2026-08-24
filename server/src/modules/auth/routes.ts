import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { attemptLogin, destroySessionToken, sessionCookieOptions, SESSION_COOKIE_NAME } from "../../shared/auth.js";
import { requireAdmin } from "../../shared/guard.js";
import { ApiError } from "../../shared/http.js";

export function registerAdminAuthRoutes(app: FastifyInstance) {
  const api = app.withTypeProvider<ZodTypeProvider>();

  api.post(
    "/login",
    {
      config: { rateLimit: { max: 10, timeWindow: "10 minutes" } },
      schema: { body: z.object({ email: z.string().email(), password: z.string().min(1) }) },
    },
    async (request, reply) => {
      const result = await attemptLogin(request.body.email, request.body.password, request.ip);
      if (!result.ok) {
        if (result.reason === "locked") {
          throw new ApiError(423, "locked", "Too many failed attempts — try again in 15 minutes.");
        }
        throw ApiError.unauthorized("Incorrect email or password.");
      }
      reply.setCookie(SESSION_COOKIE_NAME, result.token, sessionCookieOptions());
      return { data: { email: result.user.email, name: result.user.name } };
    },
  );

  api.post("/logout", { onRequest: requireAdmin }, async (request, reply) => {
    await destroySessionToken(request.cookies[SESSION_COOKIE_NAME]);
    reply.clearCookie(SESSION_COOKIE_NAME, { path: "/" });
    return { data: { ok: true } };
  });

  api.get("/me", { onRequest: requireAdmin }, async (request) => {
    return { data: { email: request.adminUser!.email, name: request.adminUser!.name } };
  });
}
