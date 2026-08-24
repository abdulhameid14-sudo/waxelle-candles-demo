import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { nanoid } from "nanoid";
import { z } from "zod";
import { prisma } from "../../shared/prisma.js";

export function registerNewsletterRoutes(app: FastifyInstance) {
  const api = app.withTypeProvider<ZodTypeProvider>();

  api.post(
    "/newsletter",
    { config: { rateLimit: { max: 5, timeWindow: "10 minutes" } }, schema: { body: z.object({ email: z.string().email() }) } },
    async (request, reply) => {
      const existing = await prisma.newsletterSubscriber.findUnique({ where: { email: request.body.email } });
      if (existing) return { data: { subscribed: true } };
      await prisma.newsletterSubscriber.create({ data: { email: request.body.email, confirmToken: nanoid(32) } });
      reply.status(201);
      return { data: { subscribed: true } };
    },
  );
}
