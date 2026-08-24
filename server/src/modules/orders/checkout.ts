import { Prisma, type PaymentMethod, type Settings } from "@prisma/client";
import { ApiError } from "../../shared/http.js";
import { prisma } from "../../shared/prisma.js";
import { deliveryDaysForZone, deliveryZone, estimatedShipDate, formatDeliveryWindow } from "../../shared/dates.js";
import { enqueueOrderConfirmationEmail } from "../../jobs/queue.js";
import { type CartLineInput, getSettingsOrThrow, priceCart } from "./pricing.js";

export interface CheckoutInput {
  lines: CartLineInput[];
  code?: string;
  customer: {
    name: string;
    email: string;
    phone: string;
    addressLine: string;
    city: string;
    governorate: string;
  };
  paymentMethod: PaymentMethod;
  giftNote?: string;
  isGift?: boolean;
  idempotencyKey?: string;
}

export async function checkout(input: CheckoutInput) {
  if (input.idempotencyKey) {
    const existing = await prisma.order.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
      include: { lines: true },
    });
    if (existing) return existing;
  }

  const settings = await getSettingsOrThrow();
  if (!settings.acceptingOrders) {
    throw ApiError.serviceUnavailable("We're not taking new orders right now — please check back soon.");
  }
  if (settings.giftNoteEnabled === false && input.giftNote) {
    input.giftNote = undefined;
  }

  const order = await runCheckoutTransaction(input, settings);

  await enqueueOrderConfirmationEmail(order.id);

  return order;
}

/**
 * Runs the actual checkout transaction, retrying once on a Serializable
 * write conflict (P2034) or transaction API error (P2028) — the shape a
 * concurrent request for the same idempotency key or the same stock row
 * actually takes under this isolation level (confirmed live: both races
 * throw P2034, not a unique-constraint P2002).
 *
 * On conflict:
 *  - If this request carried an idempotency key, re-check for the order a
 *    concurrent winner may have just created under that key and hand it
 *    back — the caller gets the SAME order, not an error, on either side
 *    of the race.
 *  - Otherwise this was stock contention: retry once. The retried
 *    transaction re-reads current stock itself, so it naturally resolves
 *    to either a second success or the real `ApiError.unprocessable`
 *    "out of stock" a sequential loser would get — never a raw 500.
 *  - A second conflict (retry also loses) is left to propagate to the
 *    shared error handler's P2034 fallback (503 "try again"), rather than
 *    retrying indefinitely against real contention.
 */
async function runCheckoutTransaction(input: CheckoutInput, settings: Settings, isRetry = false) {
  try {
    return await prisma.$transaction(
      async (tx) => {
        const priced = await priceCart(
          input.lines,
          { code: input.code, email: input.customer.email, phone: input.customer.phone, paymentMethod: input.paymentMethod },
          tx,
        );

        // Decrement stock atomically — only succeeds if enough stock remains,
        // so a race between two concurrent checkouts can't oversell.
        for (const line of priced.lines) {
          if (line.variantId) {
            const result = await tx.productVariant.updateMany({
              where: { id: line.variantId, stock: { gte: line.qty } },
              data: { stock: { decrement: line.qty } },
            });
            if (result.count === 0) {
              throw ApiError.unprocessable(`${line.name} is out of stock.`, "qty");
            }
          } else {
            const result = await tx.product.updateMany({
              where: { id: line.productId, stock: { gte: line.qty } },
              data: { stock: { decrement: line.qty } },
            });
            if (result.count === 0) {
              throw ApiError.unprocessable(`${line.name} is out of stock.`, "qty");
            }
          }
        }

        if (priced.appliedDiscount) {
          await tx.discount.update({
            where: { code: priced.appliedDiscount.code },
            data: { usedCount: { increment: 1 } },
          });
        }

        const customer = await tx.customer.upsert({
          where: { email_phone: { email: input.customer.email, phone: input.customer.phone } },
          create: {
            name: input.customer.name,
            email: input.customer.email,
            phone: input.customer.phone,
            city: input.customer.city,
            governorate: input.customer.governorate,
          },
          update: { name: input.customer.name, city: input.customer.city, governorate: input.customer.governorate },
        });

        const zone = deliveryZone(input.customer.governorate);
        const ship = estimatedShipDate(settings.pourDays);
        const deliveryDays = deliveryDaysForZone(zone, settings);
        const deliveryWindow = formatDeliveryWindow(ship.date, deliveryDays);

        const seqPreview = await tx.$queryRaw<{ nextval: bigint }[]>`SELECT nextval(pg_get_serial_sequence('"Order"', 'seq'))`;
        const seq = Number(seqPreview[0]?.nextval ?? 0);
        // Offset chosen so seeded orders #WX-2835..#WX-2841 (seq 1..7) line up,
        // and real checkouts continue naturally from #WX-2842 (seq 8).
        const orderNumber = `#WX-${2834 + seq}`;

        const created = await tx.order.create({
          data: {
            seq,
            orderNumber,
            customerId: customer.id,
            customerName: input.customer.name,
            customerEmail: input.customer.email,
            customerPhone: input.customer.phone,
            addressLine: input.customer.addressLine,
            city: input.customer.city,
            governorate: input.customer.governorate,
            subtotal: priced.subtotal,
            discountTotal: priced.discountTotal,
            shippingTotal: priced.shippingTotal,
            codFee: priced.codFee,
            total: priced.total,
            paymentMethod: input.paymentMethod,
            paymentStatus: input.paymentMethod === "cod" ? "unpaid" : "unpaid",
            giftNote: input.giftNote,
            isGift: input.isGift ?? false,
            discountCode: priced.appliedDiscount?.code,
            estimatedShipDate: ship.date,
            estimatedDeliveryWindow: deliveryWindow,
            idempotencyKey: input.idempotencyKey,
            lines: {
              create: priced.lines.map((l) => ({
                productId: l.productId,
                variantId: l.variantId,
                name: l.name,
                unitPrice: l.unitPrice,
                qty: l.qty,
                imageKey: l.imageKey,
              })),
            },
          },
          include: { lines: true },
        });

        return created;
      },
      { isolationLevel: "Serializable" },
    );
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && (err.code === "P2034" || err.code === "P2028")) {
      if (input.idempotencyKey) {
        const existing = await prisma.order.findUnique({
          where: { idempotencyKey: input.idempotencyKey },
          include: { lines: true },
        });
        if (existing) return existing;
      }
      if (!isRetry) {
        return runCheckoutTransaction(input, settings, true);
      }
    }
    throw err;
  }
}
