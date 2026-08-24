import type { Customer, OrderStatus } from "@prisma/client";
import { ApiError, type Pagination } from "../../shared/http.js";
import { prisma } from "../../shared/prisma.js";

export type CustomerSegment = "new" | "repeat" | "vip" | "wholesale";

const COUNTED_STATUSES: OrderStatus[] = ["pending", "packed", "shipped", "delivered"];
const VIP_ORDER_COUNT = 4;
const VIP_SPEND = 350000; // EGP 3,500

function deriveSegment(customer: { isWholesale: boolean }, ordersCount: number, lifetimeSpend: number): CustomerSegment {
  if (customer.isWholesale) return "wholesale";
  if (ordersCount >= VIP_ORDER_COUNT || lifetimeSpend >= VIP_SPEND) return "vip";
  if (ordersCount >= 2) return "repeat";
  return "new";
}

interface OrderMetrics {
  ordersCount: number;
  lifetimeSpend: number;
}

/**
 * One aggregate query for however many customers are in `customers`,
 * instead of a `findMany` per customer — that was the actual N+1 (every
 * list/stats endpoint issued one order query per customer in the list,
 * unbounded by pagination since it ran before pagination was applied).
 */
async function metricsFor(customers: Customer[]): Promise<Map<string, OrderMetrics>> {
  if (customers.length === 0) return new Map();
  const grouped = await prisma.order.groupBy({
    by: ["customerId"],
    where: { customerId: { in: customers.map((c) => c.id) }, status: { in: COUNTED_STATUSES } },
    _count: { _all: true },
    _sum: { total: true },
  });
  const map = new Map<string, OrderMetrics>();
  for (const row of grouped) {
    if (!row.customerId) continue;
    map.set(row.customerId, { ordersCount: row._count._all, lifetimeSpend: row._sum.total ?? 0 });
  }
  return map;
}

function withMetrics(customer: Customer, metrics: OrderMetrics | undefined) {
  const ordersCount = metrics?.ordersCount ?? 0;
  const lifetimeSpend = metrics?.lifetimeSpend ?? 0;
  return {
    id: customer.id,
    name: customer.name,
    email: customer.email,
    phone: customer.phone,
    city: customer.city,
    governorate: customer.governorate,
    ordersCount,
    lifetimeSpend,
    segment: deriveSegment(customer, ordersCount, lifetimeSpend),
    createdAt: customer.createdAt,
  };
}

export async function listCustomers(opts: { segment?: CustomerSegment; q?: string; pagination: Pagination }) {
  const where = opts.q
    ? { OR: [{ name: { contains: opts.q, mode: "insensitive" as const } }, { email: { contains: opts.q, mode: "insensitive" as const } }] }
    : {};
  const all = await prisma.customer.findMany({ where, orderBy: { createdAt: "desc" } });
  const metrics = await metricsFor(all);
  const withMetricsAll = all.map((c) => withMetrics(c, metrics.get(c.id)));
  const filtered = opts.segment ? withMetricsAll.filter((c) => c.segment === opts.segment) : withMetricsAll;
  const total = filtered.length;
  const rows = filtered.slice(opts.pagination.skip, opts.pagination.skip + opts.pagination.take);
  return { rows, total };
}

export async function getCustomerWithOrders(id: string) {
  const customer = await prisma.customer.findUnique({ where: { id } });
  if (!customer) throw ApiError.notFound();
  const metrics = await metricsFor([customer]);
  const orders = await prisma.order.findMany({ where: { customerId: id }, orderBy: { createdAt: "desc" }, include: { lines: true } });
  return { ...withMetrics(customer, metrics.get(customer.id)), orders };
}

export async function customerStats() {
  const customers = await prisma.customer.findMany();
  const metrics = await metricsFor(customers);
  const withMetricsAll = customers.map((c) => withMetrics(c, metrics.get(c.id)));
  const totalCustomers = withMetricsAll.length;
  const repeatCount = withMetricsAll.filter((c) => c.ordersCount >= 2).length;
  const repeatRate = totalCustomers === 0 ? 0 : repeatCount / totalCustomers;
  const topSpenders = [...withMetricsAll].sort((a, b) => b.lifetimeSpend - a.lifetimeSpend).slice(0, 5);
  const bySegment = withMetricsAll.reduce<Record<string, number>>((acc, c) => {
    acc[c.segment] = (acc[c.segment] ?? 0) + 1;
    return acc;
  }, {});
  return { totalCustomers, repeatRate, topSpenders, bySegment };
}
