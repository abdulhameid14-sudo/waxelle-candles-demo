import type { FastifyInstance } from "fastify";
import type { ZodTypeProvider } from "fastify-type-provider-zod";
import { z } from "zod";
import { submitQuiz } from "./service.js";

const answers = z.object({
  scent: z.enum(["warm", "fresh", "sweet", "earthy"]),
  occasion: z.enum(["self", "gift", "home"]),
  budget: z.enum(["under_300", "300_600", "600_plus"]).optional(),
});

export function registerQuizRoutes(app: FastifyInstance) {
  const api = app.withTypeProvider<ZodTypeProvider>();

  api.post("/quiz", { schema: { body: z.object({ answers, email: z.string().email().optional() }) } }, async (request) => {
    const recommendations = await submitQuiz(request.body.answers, request.body.email);
    return { data: recommendations };
  });
}
