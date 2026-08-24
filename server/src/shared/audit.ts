import { prisma } from "./prisma.js";

/**
 * Narrow a full "before" row down to just the fields a generic update
 * actually touched, so `before`/`after` on an audit-log entry are
 * symmetric (both diffed fields, not "the whole prior row" vs "only
 * what was sent") — makes the entry render as a clean diff instead of
 * needing to cross-reference `before` for anything not in the PATCH body.
 */
export function pickChanged<T extends Record<string, unknown>>(before: T, changedKeys: object): Partial<T> {
  const picked: Partial<T> = {};
  for (const key of Object.keys(changedKeys)) {
    if (key in before) picked[key as keyof T] = before[key as keyof T];
  }
  return picked;
}

export async function writeAuditLog(params: {
  adminUserId: string | null;
  action: string;
  entity: string;
  entityId?: string;
  before?: unknown;
  after?: unknown;
}) {
  await prisma.auditLog.create({
    data: {
      adminUserId: params.adminUserId,
      action: params.action,
      entity: params.entity,
      entityId: params.entityId,
      before: params.before === undefined ? undefined : (params.before as object),
      after: params.after === undefined ? undefined : (params.after as object),
    },
  });
}
