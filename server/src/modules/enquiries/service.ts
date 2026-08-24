import type { EnquiryOccasion, EnquiryStatus } from "@prisma/client";
import { ApiError, type Pagination } from "../../shared/http.js";
import { prisma } from "../../shared/prisma.js";
import { writeAuditLog } from "../../shared/audit.js";
import { enqueueEnquiryAckEmail } from "../../jobs/queue.js";

export async function submitEnquiry(input: { name: string; email: string; occasion: EnquiryOccasion; message: string; quantity?: number }) {
  const enquiry = await prisma.enquiry.create({ data: input });
  await enqueueEnquiryAckEmail(enquiry.id);
  return { id: enquiry.id };
}

export async function listEnquiries(opts: { status?: EnquiryStatus; pagination: Pagination }) {
  const where = opts.status ? { status: opts.status } : {};
  const [rows, total] = await Promise.all([
    prisma.enquiry.findMany({ where, orderBy: { createdAt: "desc" }, skip: opts.pagination.skip, take: opts.pagination.take }),
    prisma.enquiry.count({ where }),
  ]);
  return { rows, total };
}

export async function updateEnquiryStatus(adminUserId: string, id: string, status: EnquiryStatus) {
  const before = await prisma.enquiry.findUnique({ where: { id } });
  if (!before) throw ApiError.notFound();
  const enquiry = await prisma.enquiry.update({ where: { id }, data: { status } });
  await writeAuditLog({ adminUserId, action: "update_status", entity: "Enquiry", entityId: id, before: { status: before.status }, after: { status } });
  return enquiry;
}
