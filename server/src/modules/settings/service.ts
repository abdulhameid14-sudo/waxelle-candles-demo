import { ApiError } from "../../shared/http.js";
import { prisma } from "../../shared/prisma.js";
import { pickChanged, writeAuditLog } from "../../shared/audit.js";
import type { Prisma } from "@prisma/client";

export async function getSettings() {
  const settings = await prisma.settings.findUnique({ where: { id: 1 } });
  if (!settings) throw ApiError.notFound("Settings haven't been seeded yet.");
  return settings;
}

export async function updateSettings(adminUserId: string, input: Prisma.SettingsUpdateInput) {
  const before = await getSettings();
  const settings = await prisma.settings.update({ where: { id: 1 }, data: input });
  await writeAuditLog({ adminUserId, action: "update", entity: "Settings", entityId: "1", before: pickChanged(before, input), after: input });
  return settings;
}
