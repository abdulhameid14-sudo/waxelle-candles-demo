import type { AdminUser } from "@prisma/client";
import type { FastifyReply, FastifyRequest } from "fastify";
import { SESSION_COOKIE_NAME, verifySessionToken } from "./auth.js";
import { ApiError } from "./http.js";

declare module "fastify" {
  interface FastifyRequest {
    adminUser?: AdminUser;
  }
}

export async function requireAdmin(request: FastifyRequest, _reply: FastifyReply): Promise<void> {
  const token = request.cookies[SESSION_COOKIE_NAME];
  const user = await verifySessionToken(token);
  if (!user) throw ApiError.unauthorized();
  request.adminUser = user;
}
