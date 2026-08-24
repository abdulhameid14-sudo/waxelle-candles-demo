import type { OrderStatus } from "@prisma/client";
import { ApiError, type Pagination } from "../../shared/http.js";
import { prisma } from "../../shared/prisma.js";
import { formatEgp } from "../../shared/money.js";
import { writeAuditLog } from "../../shared/audit.js";
import { enqueueOrderShippedEmail } from "../../jobs/queue.js";

const ALLOWED_TRANSITIONS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["packed", "cancelled"],
  packed: ["shipped", "cancelled"],
  shipped: ["delivered"],
  delivered: ["refunded"],
  cancelled: [],
  refunded: [],
};

export async function getPublicOrder(orderNumber: string, phone: string) {
  const order = await prisma.order.findUnique({ where: { orderNumber }, include: { lines: true } });
  if (!order || order.customerPhone !== phone) {
    throw ApiError.notFound("We couldn't find an order with that number and phone.");
  }
  return order;
}

export async function listAdminOrders(opts: { status?: OrderStatus; q?: string; pagination: Pagination }) {
  const where = {
    ...(opts.status ? { status: opts.status } : {}),
    ...(opts.q
      ? {
          OR: [
            { orderNumber: { contains: opts.q, mode: "insensitive" as const } },
            { customerName: { contains: opts.q, mode: "insensitive" as const } },
            { customerEmail: { contains: opts.q, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };
  const [rows, total] = await Promise.all([
    prisma.order.findMany({ where, orderBy: { createdAt: "desc" }, skip: opts.pagination.skip, take: opts.pagination.take, include: { lines: true } }),
    prisma.order.count({ where }),
  ]);
  return { rows, total };
}

export async function getAdminOrder(id: string) {
  const order = await prisma.order.findUnique({ where: { id }, include: { lines: true } });
  if (!order) throw ApiError.notFound();
  return order;
}

export async function updateOrderStatus(adminUserId: string, id: string, next: OrderStatus) {
  const order = await prisma.order.findUnique({ where: { id }, include: { lines: true } });
  if (!order) throw ApiError.notFound();

  const allowed = ALLOWED_TRANSITIONS[order.status];
  if (!allowed.includes(next)) {
    throw ApiError.badRequest(`Can't move an order from ${order.status} to ${next}.`, "status");
  }

  const timestampField: Partial<Record<OrderStatus, string>> = {
    packed: "packedAt",
    shipped: "shippedAt",
    delivered: "deliveredAt",
    cancelled: "cancelledAt",
    refunded: "refundedAt",
  };
  const field = timestampField[next];

  const updated = await prisma.$transaction(async (tx) => {
    const result = await tx.order.update({
      where: { id },
      data: { status: next, ...(field ? { [field]: new Date() } : {}) },
      include: { lines: true },
    });

    if (next === "cancelled" || next === "refunded") {
      for (const line of result.lines) {
        if (!line.productId) continue;
        if (line.variantId) {
          await tx.productVariant.update({ where: { id: line.variantId }, data: { stock: { increment: line.qty } } });
        } else {
          await tx.product.update({ where: { id: line.productId }, data: { stock: { increment: line.qty } } });
        }
      }
    }

    return result;
  });

  await writeAuditLog({
    adminUserId,
    action: "status_change",
    entity: "Order",
    entityId: id,
    before: { status: order.status },
    after: { status: next },
  });

  if (next === "shipped") {
    await enqueueOrderShippedEmail(order.id);
  }

  return updated;
}

/**
 * Every value here can originate from the public, unauthenticated checkout
 * payload (customer name/address/gift note, product name snapshot) and is
 * rendered as text/html for an authenticated admin — escape unconditionally,
 * never trust that a given field "shouldn't" contain markup.
 */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function packingSlipHtml(order: Awaited<ReturnType<typeof getAdminOrder>>): string {
  const lines = order.lines
    .map(
      (l) =>
        `<tr><td>${escapeHtml(l.name)}</td><td>${l.qty}</td><td>${formatEgp(l.unitPrice)}</td><td>${formatEgp(l.unitPrice * l.qty)}</td></tr>`,
    )
    .join("");
  return `<!doctype html>
<html><head><meta charset="utf-8"><title>Packing slip — ${escapeHtml(order.orderNumber)}</title>
<style>
  body { font-family: Georgia, serif; color: #2A2118; padding: 40px; }
  h1 { font-size: 22px; }
  table { width: 100%; border-collapse: collapse; margin-top: 20px; }
  td, th { text-align: left; padding: 8px 0; border-bottom: 1px solid #ddd; font-size: 14px; }
  .meta { font-size: 13px; color: #555; margin-top: 6px; }
</style></head>
<body>
  <h1>Waxelle by Mahy — Packing slip</h1>
  <div class="meta">Order ${escapeHtml(order.orderNumber)} &middot; ${order.createdAt.toDateString()}</div>
  <div class="meta">${escapeHtml(order.customerName)} &middot; ${escapeHtml(order.customerPhone)}</div>
  <div class="meta">${escapeHtml(order.addressLine)}, ${escapeHtml(order.city)}, ${escapeHtml(order.governorate)}</div>
  ${order.isGift ? `<div class="meta"><strong>Gift order</strong>${order.giftNote ? `: "${escapeHtml(order.giftNote)}"` : ""}</div>` : ""}
  <table>
    <thead><tr><th>Item</th><th>Qty</th><th>Unit</th><th>Total</th></tr></thead>
    <tbody>${lines}</tbody>
  </table>
  <div class="meta" style="margin-top:20px">Subtotal: ${formatEgp(order.subtotal)} &middot; Shipping: ${formatEgp(order.shippingTotal)} &middot; Discount: -${formatEgp(order.discountTotal)}</div>
  <div class="meta"><strong>Total: ${formatEgp(order.total)}</strong></div>
</body></html>`;
}

export async function ordersToCsv(opts: { status?: OrderStatus; q?: string }): Promise<string> {
  const where = {
    ...(opts.status ? { status: opts.status } : {}),
    ...(opts.q ? { orderNumber: { contains: opts.q, mode: "insensitive" as const } } : {}),
  };
  const orders = await prisma.order.findMany({ where, orderBy: { createdAt: "desc" } });
  const header = "order_number,customer_name,customer_email,status,payment_method,total_egp,created_at";
  const rows = orders.map((o) =>
    [o.orderNumber, csvSafe(o.customerName), csvSafe(o.customerEmail), o.status, o.paymentMethod, (o.total / 100).toFixed(2), o.createdAt.toISOString()].join(","),
  );
  return [header, ...rows].join("\n");
}

// customerName and customerEmail are checkout-customer-controlled. Without
// this, a name like "=1+1+cmd|' /C calc'!A1" is only comma/quote-escaped —
// the leading `=` survives and a spreadsheet app opening the export
// evaluates it as a formula (classic CSV/DDE injection). Prefixing a
// leading =, +, -, or @ with a single quote is the standard mitigation
// (OWASP CSV Injection): spreadsheet apps then treat the cell as literal
// text instead of a formula.
function csvSafe(value: string): string {
  const guarded = /^[=+\-@]/.test(value) ? `'${value}` : value;
  return /[,"\n]/.test(guarded) ? `"${guarded.replace(/"/g, '""')}"` : guarded;
}
