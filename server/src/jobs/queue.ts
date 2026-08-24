import PgBoss from "pg-boss";
import { prisma } from "../shared/prisma.js";
import {
  enquiryAckEmail,
  lowStockDigestEmail,
  mailer,
  orderConfirmationEmail,
  orderShippedEmail,
  reviewApprovedEmail,
} from "../shared/mailer.js";
import { formatEgp } from "../shared/money.js";

export const JOBS = {
  orderConfirmation: "email.order-confirmation",
  orderShipped: "email.order-shipped",
  reviewApproved: "email.review-approved",
  enquiryAck: "email.enquiry-ack",
  lowStockDigest: "email.low-stock-digest",
} as const;

let boss: PgBoss | null = null;
let starting: Promise<PgBoss> | null = null;

async function getBoss(): Promise<PgBoss> {
  if (boss) return boss;
  if (!starting) {
    starting = (async () => {
      const instance = new PgBoss({ connectionString: process.env.DATABASE_URL });
      instance.on("error", (err) => console.error("[pg-boss]", err));
      await instance.start();
      await registerWorkers(instance);
      boss = instance;
      return instance;
    })();
  }
  return starting;
}

export async function startJobQueue(): Promise<void> {
  await getBoss();
}

export async function stopJobQueue(): Promise<void> {
  if (boss) await boss.stop({ graceful: true, timeout: 5000 });
}

async function registerWorkers(instance: PgBoss) {
  // pg-boss v10 requires a queue to exist before you can work/schedule/send to it.
  for (const name of Object.values(JOBS)) {
    await instance.createQueue(name);
  }

  await instance.work<{ orderId: string }>(JOBS.orderConfirmation, async ([job]) => {
    if (!job) return;
    const order = await prisma.order.findUnique({ where: { id: job.data.orderId } });
    if (!order) return;
    const email = orderConfirmationEmail({
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      total: formatEgp(order.total),
      estimatedShipDate: order.estimatedShipDate
        ? new Intl.DateTimeFormat("en-US", { timeZone: "Africa/Cairo", month: "long", day: "numeric" }).format(
            order.estimatedShipDate,
          )
        : "soon",
    });
    await mailer.send({ ...email, to: order.customerEmail });
  });

  await instance.work<{ orderId: string }>(JOBS.orderShipped, async ([job]) => {
    if (!job) return;
    const order = await prisma.order.findUnique({ where: { id: job.data.orderId } });
    if (!order) return;
    const email = orderShippedEmail({ orderNumber: order.orderNumber, customerName: order.customerName });
    await mailer.send({ ...email, to: order.customerEmail });
  });

  await instance.work<{ reviewId: string }>(JOBS.reviewApproved, async ([job]) => {
    if (!job) return;
    const review = await prisma.review.findUnique({ where: { id: job.data.reviewId }, include: { product: true } });
    if (!review) return;
    const email = reviewApprovedEmail({ customerName: review.authorName, productName: review.product.name });
    await mailer.send({ ...email, to: review.email });
  });

  await instance.work<{ enquiryId: string }>(JOBS.enquiryAck, async ([job]) => {
    if (!job) return;
    const enquiry = await prisma.enquiry.findUnique({ where: { id: job.data.enquiryId } });
    if (!enquiry) return;
    const email = enquiryAckEmail({ name: enquiry.name });
    await mailer.send({ ...email, to: enquiry.email });
  });

  await instance.work(JOBS.lowStockDigest, async () => {
    const settings = await prisma.settings.findUnique({ where: { id: 1 } });
    if (!settings?.lowStockAlerts) return;
    const items = await prisma.product.findMany({
      where: { isLive: true, deletedAt: null, stock: { lt: settings.lowStockThreshold } },
      select: { name: true, stock: true },
      orderBy: { stock: "asc" },
    });
    if (items.length === 0) return;
    const email = lowStockDigestEmail({ items });
    await mailer.send({ ...email, to: settings.contactEmail });
  });

  // Daily low-stock digest — pg-boss's own cron scheduling (no cron-in-process).
  await instance.schedule(JOBS.lowStockDigest, "0 7 * * *", {}, { tz: "Africa/Cairo" });
}

export async function enqueueOrderConfirmationEmail(orderId: string) {
  const instance = await getBoss();
  await instance.send(JOBS.orderConfirmation, { orderId });
}

export async function enqueueOrderShippedEmail(orderId: string) {
  const instance = await getBoss();
  await instance.send(JOBS.orderShipped, { orderId });
}

export async function enqueueReviewApprovedEmail(reviewId: string) {
  const instance = await getBoss();
  await instance.send(JOBS.reviewApproved, { reviewId });
}

export async function enqueueEnquiryAckEmail(enquiryId: string) {
  const instance = await getBoss();
  await instance.send(JOBS.enquiryAck, { enquiryId });
}
