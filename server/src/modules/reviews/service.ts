import { ApiError, type Pagination } from "../../shared/http.js";
import { prisma } from "../../shared/prisma.js";
import { storage } from "../../shared/storage.js";
import { writeAuditLog } from "../../shared/audit.js";
import { enqueueReviewApprovedEmail } from "../../jobs/queue.js";

function toPublicReview(review: { id: string; authorName: string; rating: number; body: string; photo: string | null; createdAt: Date; orderId: string | null }) {
  return {
    id: review.id,
    authorName: review.authorName,
    rating: review.rating,
    body: review.body,
    photo: review.photo,
    verifiedPurchase: Boolean(review.orderId),
    createdAt: review.createdAt,
  };
}

export async function listApprovedReviews(opts: { productId?: string; pagination: Pagination }) {
  const where = { status: "approved" as const, ...(opts.productId ? { productId: opts.productId } : {}) };
  const [rows, total] = await Promise.all([
    prisma.review.findMany({ where, orderBy: { createdAt: "desc" }, skip: opts.pagination.skip, take: opts.pagination.take }),
    prisma.review.count({ where }),
  ]);
  return { rows: rows.map(toPublicReview), total };
}

export async function submitReview(input: {
  productId: string;
  authorName: string;
  email: string;
  rating: number;
  body: string;
  photo?: string;
  honeypot?: string;
}) {
  if (input.honeypot) {
    // Silently accept — don't tip off bots that they were caught.
    return { id: "ignored" };
  }
  const product = await prisma.product.findUnique({ where: { id: input.productId } });
  if (!product) throw ApiError.notFound("We couldn't find that product.");

  // This checks "does an order for this product exist under this email" —
  // it's real signal, but it's NOT identity verification: review submission
  // has no auth, so anyone can type any email and inherit its order history.
  // The public-facing label reflects that (see Reviews.tsx: "Purchase on
  // file", not "Verified purchase") — real ownership verification would
  // need an auth/magic-link flow this guest-checkout store doesn't have,
  // which is a bigger feature than this label-honesty fix.
  const order = await prisma.order.findFirst({
    where: { customerEmail: input.email, lines: { some: { productId: input.productId } } },
  });

  const review = await prisma.review.create({
    data: {
      productId: input.productId,
      authorName: input.authorName,
      email: input.email,
      rating: input.rating,
      body: input.body,
      photo: input.photo,
      orderId: order?.id,
      status: "pending",
    },
  });
  return { id: review.id };
}

async function recomputeProductRating(productId: string) {
  const agg = await prisma.review.aggregate({
    where: { productId, status: "approved" },
    _avg: { rating: true },
    _count: { rating: true },
  });
  await prisma.product.update({
    where: { id: productId },
    data: { ratingAverage: agg._avg.rating ?? 0, ratingCount: agg._count.rating },
  });
}

export async function listAdminReviews(opts: { status?: "pending" | "approved" | "rejected"; pagination: Pagination }) {
  const where = opts.status ? { status: opts.status } : {};
  const [rows, total] = await Promise.all([
    prisma.review.findMany({
      where,
      orderBy: { createdAt: "asc" },
      skip: opts.pagination.skip,
      take: opts.pagination.take,
      include: {
        product: { select: { name: true, slug: true, images: { orderBy: { position: "asc" }, take: 1, select: { storageKey: true } } } },
      },
    }),
    prisma.review.count({ where }),
  ]);
  return {
    rows: rows.map((r) => ({
      ...r,
      product: { name: r.product.name, slug: r.product.slug, image: r.product.images[0] ? storage.url(r.product.images[0].storageKey) : null },
    })),
    total,
  };
}

export async function moderateReview(adminUserId: string, id: string, decision: "approve" | "reject") {
  const before = await prisma.review.findUnique({ where: { id } });
  if (!before) throw ApiError.notFound();

  const status = decision === "approve" ? "approved" : "rejected";
  const review = await prisma.review.update({ where: { id }, data: { status } });
  await writeAuditLog({ adminUserId, action: decision, entity: "Review", entityId: id, before: { status: before.status }, after: { status } });

  if (status === "approved") {
    await recomputeProductRating(review.productId);
    await enqueueReviewApprovedEmail(review.id);
  }
  return review;
}
