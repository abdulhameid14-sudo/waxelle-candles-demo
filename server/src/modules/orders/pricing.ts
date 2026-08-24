import type { Discount, Prisma, PaymentMethod, Settings } from "@prisma/client";
import { ApiError } from "../../shared/http.js";
import { prisma } from "../../shared/prisma.js";

export type Db = Prisma.TransactionClient | typeof prisma;

export interface CartLineInput {
  productId: string;
  variantId?: string;
  qty: number;
}

export interface PricedLine {
  productId: string;
  variantId: string | null;
  name: string;
  unitPrice: number;
  qty: number;
  lineTotal: number;
  imageKey: string | null;
  stock: number;
}

export interface PriceCartResult {
  lines: PricedLine[];
  subtotal: number;
  discountTotal: number;
  shippingTotal: number;
  codFee: number;
  total: number;
  freeShippingGap: number;
  appliedDiscount: { code: string; type: Discount["type"] } | null;
}

/**
 * Server-authoritative pricing. The cart only ever posts product/variant ids
 * and quantities — every line, discount, shipping, and fee is recomputed
 * from the database here. Never trust a client-supplied price.
 */
export async function priceCart(
  lines: CartLineInput[],
  opts: { code?: string; email?: string; phone?: string; paymentMethod?: PaymentMethod },
  db: Db = prisma,
): Promise<PriceCartResult> {
  if (lines.length === 0) {
    throw ApiError.badRequest("Your cart is empty.");
  }

  const settings = await getSettingsOrThrow(db);

  const pricedLines: PricedLine[] = [];
  for (const line of lines) {
    if (line.qty < 1) throw ApiError.badRequest("Quantity must be at least 1.", "qty");

    const product = await db.product.findUnique({
      where: { id: line.productId },
      include: { variants: true, images: { orderBy: { position: "asc" }, take: 1 } },
    });
    if (!product || product.deletedAt || !product.isLive) {
      throw ApiError.unprocessable(`One of the items in your cart is no longer available.`, "productId");
    }

    let unitPrice = product.price;
    let availableStock = product.stock;
    let variantId: string | null = null;

    if (line.variantId) {
      const variant = product.variants.find((v) => v.id === line.variantId);
      if (!variant) throw ApiError.unprocessable("That option is no longer available.", "variantId");
      unitPrice += variant.priceDelta;
      availableStock = variant.stock;
      variantId = variant.id;
    }

    if (availableStock < line.qty) {
      throw ApiError.unprocessable(`${product.name} only has ${availableStock} left in stock.`, "qty");
    }

    pricedLines.push({
      productId: product.id,
      variantId,
      name: product.name,
      unitPrice,
      qty: line.qty,
      lineTotal: unitPrice * line.qty,
      imageKey: product.images[0]?.storageKey ?? null,
      stock: availableStock,
    });
  }

  const subtotal = pricedLines.reduce((sum, l) => sum + l.lineTotal, 0);
  const freeShippingGap = Math.max(0, settings.freeShippingThreshold - subtotal);
  let shippingTotal = subtotal >= settings.freeShippingThreshold ? 0 : settings.flatShipping;

  let discountTotal = 0;
  let appliedDiscount: PriceCartResult["appliedDiscount"] = null;

  if (opts.code) {
    const discount = await validateDiscount(opts.code, { subtotal, email: opts.email, phone: opts.phone }, db);
    appliedDiscount = { code: discount.code, type: discount.type };
    if (discount.type === "percent") {
      discountTotal = Math.min(subtotal, Math.round((subtotal * discount.value) / 100));
    } else if (discount.type === "fixed") {
      discountTotal = Math.min(subtotal, discount.value);
    } else if (discount.type === "free_shipping") {
      shippingTotal = 0;
    }
    // gift_with_order: no monetary effect here — fulfilment adds the gift; tracked via appliedDiscount.
  }

  let codFee = 0;
  if (opts.paymentMethod === "cod") {
    if (!settings.codEnabled) {
      throw ApiError.badRequest("Cash on delivery isn't available right now.", "paymentMethod");
    }
    codFee = settings.codFee;
  }

  const total = Math.max(0, subtotal - discountTotal + shippingTotal + codFee);

  return { lines: pricedLines, subtotal, discountTotal, shippingTotal, codFee, total, freeShippingGap, appliedDiscount };
}

export async function validateDiscount(
  rawCode: string,
  ctx: { subtotal: number; email?: string; phone?: string },
  db: Db = prisma,
): Promise<Discount> {
  const code = rawCode.trim().toUpperCase();
  const discount = await db.discount.findUnique({ where: { code } });
  if (!discount || discount.disabled) {
    throw ApiError.unprocessable("That discount code isn't valid.", "code");
  }
  const now = new Date();
  if (discount.startsAt && discount.startsAt > now) {
    throw ApiError.unprocessable("That discount code isn't active yet.", "code");
  }
  if (discount.endsAt && discount.endsAt < now) {
    throw ApiError.unprocessable("That discount code has expired.", "code");
  }
  if (discount.minSpend && ctx.subtotal < discount.minSpend) {
    throw ApiError.unprocessable(`That code needs a minimum spend of ${discount.minSpend / 100} EGP.`, "code");
  }
  if (discount.usageLimit !== null && discount.usedCount >= discount.usageLimit) {
    throw ApiError.unprocessable("That discount code has reached its usage limit.", "code");
  }
  if (discount.firstOrderOnly) {
    if (!ctx.email || !ctx.phone) {
      throw ApiError.unprocessable("That code is for first orders only.", "code");
    }
    const priorOrder = await db.order.findFirst({
      where: { customerEmail: ctx.email, customerPhone: ctx.phone },
    });
    if (priorOrder) {
      throw ApiError.unprocessable("That code is for first orders only.", "code");
    }
  }
  return discount;
}

export async function getSettingsOrThrow(db: Db = prisma): Promise<Settings> {
  const settings = await db.settings.findUnique({ where: { id: 1 } });
  if (!settings) throw new Error("Settings row is missing — run the seed script.");
  return settings;
}
