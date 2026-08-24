import type { OrderStatus } from "@prisma/client";
import { prisma } from "../../shared/prisma.js";

const REVENUE_STATUSES: OrderStatus[] = ["pending", "packed", "shipped", "delivered"];
const DAY_MS = 24 * 60 * 60 * 1000;

export async function getDashboard() {
  const now = new Date();
  const start30 = new Date(now.getTime() - 30 * DAY_MS);
  const start60 = new Date(now.getTime() - 60 * DAY_MS);

  const [current, previous, awaitingPack, newCustomers, settings, lowStock, salesSeries, topSellers, failedJobs] = await Promise.all([
    prisma.order.aggregate({
      where: { createdAt: { gte: start30 }, status: { in: REVENUE_STATUSES } },
      _sum: { total: true },
      _count: true,
    }),
    prisma.order.aggregate({
      where: { createdAt: { gte: start60, lt: start30 }, status: { in: REVENUE_STATUSES } },
      _sum: { total: true },
    }),
    prisma.order.count({ where: { status: "pending" } }),
    prisma.customer.count({ where: { createdAt: { gte: start30 } } }),
    prisma.settings.findUnique({ where: { id: 1 } }),
    prisma.product.findMany({
      where: { isLive: true, deletedAt: null },
      orderBy: { stock: "asc" },
      take: 8,
      select: { id: true, name: true, stock: true },
    }),
    weeklySalesSeries(12),
    topSellingProducts(start30),
    recentFailedJobs(),
  ]);

  const revenue30d = current._sum.total ?? 0;
  const revenuePrev30d = previous._sum.total ?? 0;
  const revenueDeltaPct = revenuePrev30d === 0 ? null : ((revenue30d - revenuePrev30d) / revenuePrev30d) * 100;
  const orderCount = current._count;
  const aov = orderCount === 0 ? 0 : Math.round(revenue30d / orderCount);
  const lowStockThreshold = settings?.lowStockThreshold ?? 5;

  return {
    revenue30d,
    revenueDeltaPct,
    orderCount,
    awaitingPackCount: awaitingPack,
    newCustomers,
    aov,
    salesSeries,
    topSellers,
    lowStock: lowStock.filter((p) => p.stock < lowStockThreshold),
    failedJobs,
  };
}

interface FailedJob {
  id: string;
  name: string;
  created_on: Date;
  output: unknown;
}

// pg-boss retries failed email jobs on its own (default retryLimit: 2), so
// a single failure isn't an outage — but a systematic one (e.g. a bad mail
// API key in production) would otherwise sit invisible in pg-boss's own
// tables with nothing in the admin UI surfacing it.
async function recentFailedJobs() {
  try {
    return await prisma.$queryRaw<FailedJob[]>`
      SELECT id, name, created_on, output
      FROM pgboss.job
      WHERE state = 'failed'
      ORDER BY created_on DESC
      LIMIT 10
    `;
  } catch {
    // pg-boss schema may not exist yet in an environment where the job
    // queue has never started (e.g. a fresh test database) — don't let
    // that take down the whole dashboard.
    return [];
  }
}

async function weeklySalesSeries(weeks: number) {
  const now = new Date();
  const windows = Array.from({ length: weeks }, (_, idx) => {
    const i = weeks - 1 - idx;
    const end = new Date(now.getTime() - i * 7 * DAY_MS);
    const start = new Date(end.getTime() - 7 * DAY_MS);
    return { start, end };
  });

  // 12 independent aggregates fired concurrently instead of one at a time —
  // same query count, but as one round-trip batch rather than 12 sequential
  // ones (a real groupBy can't express this weekly bucketing directly
  // without a raw date-truncation expression, which isn't worth it here).
  const aggregates = await Promise.all(
    windows.map(({ start, end }) =>
      prisma.order.aggregate({
        where: { createdAt: { gte: start, lt: end }, status: { in: REVENUE_STATUSES } },
        _sum: { total: true },
      }),
    ),
  );

  return windows.map(({ start }, idx) => ({
    weekStart: start.toISOString().slice(0, 10),
    revenue: aggregates[idx]!._sum.total ?? 0,
  }));
}

async function topSellingProducts(since: Date) {
  const grouped = await prisma.orderLine.groupBy({
    by: ["productId"],
    where: { order: { createdAt: { gte: since }, status: { in: REVENUE_STATUSES } } },
    _sum: { qty: true },
    orderBy: { _sum: { qty: "desc" } },
    take: 5,
  });
  const productIds = grouped.map((g) => g.productId).filter((id): id is string => Boolean(id));
  const products = await prisma.product.findMany({ where: { id: { in: productIds } }, select: { id: true, name: true } });
  const byId = new Map(products.map((p) => [p.id, p.name]));
  return grouped
    .filter((g) => g.productId)
    .map((g) => ({ productId: g.productId as string, name: byId.get(g.productId as string) ?? "Unknown", qty: g._sum.qty ?? 0 }));
}
