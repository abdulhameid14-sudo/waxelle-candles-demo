import request from "supertest";
import type { FastifyInstance } from "fastify";
import { buildApp } from "../src/app.js";

export async function makeApp(): Promise<FastifyInstance> {
  const app = await buildApp();
  await app.ready();
  return app;
}

export function agent(app: FastifyInstance) {
  return request(app.server);
}
