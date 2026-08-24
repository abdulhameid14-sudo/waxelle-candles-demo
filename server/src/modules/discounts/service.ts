import type { Discount, DiscountType } from "@prisma/client";
import { ApiError, type Pagination } from "../../shared/http.js";
import { prisma } from "../../shared/prisma.js";
import { pickChanged, writeAuditLog } from "../../shared/audit.js";

export type DiscountState = "scheduled" | "active" | "expired" | "disabled";

export function discountState(discount: Discount): DiscountState {
  if (discount.disabled) return "disabled";
  const now = new Date();
  if (discount.startsAt && discount.startsAt > now) return "scheduled";
  if (discount.endsAt && discount.endsAt < now) return "expired";
  if (discount.usageLimit !== null && discount.usedCount >= discount.usageLimit) return "expired";
  return "active";
}

function present(discount: Discount) {
  return { ...discount, state: discountState(discount) };
}

export async function listDiscounts(pagination: Pagination) {
  const [rows, total] = await Promise.all([
    prisma.discount.findMany({ orderBy: { createdAt: "desc" }, skip: pagination.skip, take: pagination.take }),
    prisma.discount.count(),
  ]);
  return { rows: rows.map(present), total };
}

export interface DiscountInput {
  code: string;
  type: DiscountType;
  value: number;
  startsAt?: Date | null;
  endsAt?: Date | null;
  minSpend?: number | null;
  firstOrderOnly?: boolean;
  usageLimit?: number | null;
  disabled?: boolean;
}

export async function createDiscount(adminUserId: string, input: DiscountInput) {
  const code = input.code.trim().toUpperCase();
  const existing = await prisma.discount.findUnique({ where: { code } });
  if (existing) throw ApiError.conflict("That code already exists.", "code");
  const discount = await prisma.discount.create({ data: { ...input, code } });
  await writeAuditLog({ adminUserId, action: "create", entity: "Discount", entityId: discount.id, after: input });
  return present(discount);
}

export async function updateDiscount(adminUserId: string, id: string, input: Partial<DiscountInput>) {
  const before = await prisma.discount.findUnique({ where: { id } });
  if (!before) throw ApiError.notFound();
  const data = { ...input, ...(input.code ? { code: input.code.trim().toUpperCase() } : {}) };
  const discount = await prisma.discount.update({ where: { id }, data });
  await writeAuditLog({ adminUserId, action: "update", entity: "Discount", entityId: id, before: pickChanged(before, input), after: input });
  return present(discount);
}

export async function deleteDiscount(adminUserId: string, id: string) {
  const before = await prisma.discount.findUnique({ where: { id } });
  if (!before) throw ApiError.notFound();
  await prisma.discount.delete({ where: { id } });
  await writeAuditLog({ adminUserId, action: "delete", entity: "Discount", entityId: id, before });
}
