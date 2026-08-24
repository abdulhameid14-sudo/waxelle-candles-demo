import { buildApp } from "./app.js";
import { startJobQueue, stopJobQueue } from "./jobs/queue.js";

async function main() {
  const app = await buildApp();
  await startJobQueue();

  const port = Number.parseInt(process.env.PORT ?? "4000", 10);
  await app.listen({ port, host: "0.0.0.0" });

  const shutdown = async () => {
    await stopJobQueue();
    await app.close();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
