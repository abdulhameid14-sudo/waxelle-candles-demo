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

async function withMetrics(customer: Customer) {
  const orders = await prisma.order.findMany({
    where: { customerId: customer.id, status: { in: COUNTED_STATUSES } },
  });
  const ordersCount = orders.length;
  const lifetimeSpend = orders.reduce((sum, o) => sum + o.total, 0);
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
  const withMetricsAll = await Promise.all(all.map(withMetrics));
  const filtered = opts.segment ? withMetricsAll.filter((c) => c.segment === opts.segment) : withMetricsAll;
  const total = filtered.length;
  const rows = filtered.slice(opts.pagination.skip, opts.pagination.skip + opts.pagination.take);
  return { rows, total };
}

export async function getCustomerWithOrders(id: string) {
  const customer = await prisma.customer.findUnique({ where: { id } });
  if (!customer) throw ApiError.notFound();
  const metrics = await withMetrics(customer);
  const orders = await prisma.order.findMany({ where: { customerId: id }, orderBy: { createdAt: "desc" }, include: { lines: true } });
  return { ...metrics, orders };
}

export async function customerStats() {
  const customers = await prisma.customer.findMany();
  const withMetricsAll = await Promise.all(customers.map(withMetrics));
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
