/**
 * Seeds from the front-end's own existing arrays (app/storefront/data.ts,
 * app/admin/data.ts) so the screens that already render this content keep
 * showing the same thing, now backed by real rows.
 */
import { PrismaClient, type ProductBadge, type ProductCategory } from "@prisma/client";
import argon2 from "argon2";
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { priceCart } from "../src/modules/orders/pricing.js";
import { REAL_IMAGE_FILENAMES } from "../src/shared/known-images.js";

const prisma = new PrismaClient();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

// The only filenames we have real photography for — everything else seeds
// with no ProductImage row, and the front-end shows its branded placeholder.
const REAL_IMAGES = [...REAL_IMAGE_FILENAMES];

function slugify(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

function mapBadge(raw: string): ProductBadge | null {
  const map: Record<string, ProductBadge> = {
    "Best seller": "best_seller",
    New: "new",
    Seasonal: "seasonal",
    "Made to order": "made_to_order",
  };
  return map[raw] ?? null;
}

interface SeedProduct {
  name: string;
  note: string;
  price: number; // EGP
  cat: string;
  badge: string;
  img: string;
  alt: string;
  stock: number;
  isLive: boolean;
}

// Mirrors app/storefront/data.ts ALL_PRODUCTS, with stock/live taken from
// app/admin/data.ts INVENTORY where that product appears there, and
// reasonable values invented for the rest (INVENTORY only lists 8 of 16).
const PRODUCTS: SeedProduct[] = [
  { name: "Coconut Shell Candle", note: "Coconut milk & vanilla", price: 320, cat: "coconut", badge: "Best seller", img: "coconut-stand.jpg", alt: "coconut-duo.jpg", stock: 34, isLive: true },
  { name: "Coconut Trio Set", note: "Unscented, natural wick", price: 850, cat: "coconut", badge: "", img: "coconut-many.jpg", alt: "coconut-hand.jpg", stock: 9, isLive: true },
  { name: "Bridal Wax Bouquet", note: "Peony, rose, gypsophila", price: 1450, cat: "bouquets", badge: "Made to order", img: "bouquet-blue-hero.jpg", alt: "blue-rose-bouquet.jpg", stock: 4, isLive: true },
  { name: "Cotton Candy Bouquet", note: "Sugared almond & musk", price: 1200, cat: "bouquets", badge: "New", img: "blue-rose-bouquet.jpg", alt: "bouquet-blue-hero.jpg", stock: 6, isLive: true },
  { name: "Milky Way Jar", note: "Amber, oud, night bloom", price: 480, cat: "galaxy", badge: "", img: "galaxy-jar-2.jpg", alt: "galaxy-jar-2.jpg", stock: 21, isLive: true },
  { name: "Deep Space Bowl", note: "Sea salt & cedar", price: 520, cat: "galaxy", badge: "", img: "galaxy-jar-2.jpg", alt: "space-candle.jpg", stock: 14, isLive: true },
  { name: "Lavender Lotion Candle", note: "Lavender dream, warms to lotion", price: 390, cat: "lotion", badge: "New", img: "lotion-set.jpg", alt: "lotion-set.jpg", stock: 3, isLive: true },
  { name: "Lotion Duo Set", note: "Lavender & blush rose", price: 720, cat: "lotion", badge: "", img: "lotion-set.jpg", alt: "lotion-set.jpg", stock: 12, isLive: true },
  { name: "Kiwi Slice Candles", note: "Green fig & citrus peel", price: 260, cat: "novelty", badge: "", img: "kiwi-slice.jpg", alt: "fruit-tray.jpg", stock: 22, isLive: true },
  { name: "Iced Coffee Candle", note: "Roasted coffee & cream", price: 340, cat: "novelty", badge: "Best seller", img: "iced-coffee.jpg", alt: "fruit-tray.jpg", stock: 17, isLive: true },
  { name: "Carved Log Candle", note: "Cedarwood & smoke", price: 430, cat: "novelty", badge: "", img: "log-candle.jpg", alt: "beach-candle.jpg", stock: 15, isLive: true },
  { name: "Beach In Your Palm", note: "Coconut water & sand", price: 380, cat: "novelty", badge: "", img: "beach-candle.jpg", alt: "kiwi-slice.jpg", stock: 18, isLive: true },
  { name: "Character Candle Set", note: "Unscented, pastel wax", price: 300, cat: "novelty", badge: "", img: "characters.jpg", alt: "kiwi-slice.jpg", stock: 20, isLive: true },
  { name: "Peach Signature Jar", note: "Peach blossom & amber", price: 410, cat: "gifts", badge: "", img: "peach-jar.jpg", alt: "white-jar.jpg", stock: 16, isLive: true },
  { name: "Valentine Whipped Jar", note: "Strawberry cream", price: 460, cat: "gifts", badge: "Seasonal", img: "valentine-whip.jpg", alt: "white-jar.jpg", stock: 0, isLive: false },
  { name: "The Gift Box", note: "Two candles, note, ribbon", price: 980, cat: "gifts", badge: "", img: "giftbox.jpg", alt: "coconut-duo.jpg", stock: 11, isLive: true },
];

const COLLECTIONS: { slug: string; title: string; subtitle: string; heroImage: string; productNames: string[] }[] = [
  { slug: "coconut-candles", title: "Coconut Candles", subtitle: "Best seller · 6 pieces", heroImage: "coconut-stand.jpg", productNames: ["Coconut Shell Candle", "Coconut Trio Set"] },
  { slug: "flower-bouquets", title: "Flower Bouquets", subtitle: "Bridal & birthday", heroImage: "bouquet-blue-hero.jpg", productNames: ["Bridal Wax Bouquet", "Cotton Candy Bouquet"] },
  { slug: "beach-collection", title: "Beach Collection", subtitle: "", heroImage: "beach-candle.jpg", productNames: ["Beach In Your Palm"] },
  { slug: "character-candles", title: "Character Candles", subtitle: "", heroImage: "characters.jpg", productNames: ["Character Candle Set"] },
  { slug: "galaxy-candles", title: "Galaxy Candles", subtitle: "", heroImage: "galaxy-jar-2.jpg", productNames: ["Milky Way Jar", "Deep Space Bowl"] },
  { slug: "lavender-lotion-candles", title: "Lavender Lotion Candles", subtitle: "Burn it, then warm it into your hands", heroImage: "lotion-set.jpg", productNames: ["Lavender Lotion Candle", "Lotion Duo Set"] },
  { slug: "gift-boxes", title: "Gift Boxes", subtitle: "Wrapped, ribboned, ready to give", heroImage: "giftbox.jpg", productNames: ["The Gift Box"] },
];

interface SeedCustomer {
  name: string;
  email: string;
  city: string;
  governorate: string;
  isWholesale: boolean;
}

const GOVERNORATE_BY_CITY: Record<string, string> = {
  Cairo: "Cairo",
  Alexandria: "Alexandria",
  Giza: "Giza",
  Mansoura: "Dakahlia",
  Tanta: "Gharbia",
};

const CUSTOMERS: SeedCustomer[] = [
  { name: "Nour Abdelrahman", email: "nour.a@mail.com", city: "Cairo", governorate: "Cairo", isWholesale: false },
  { name: "Salma Hegazy", email: "salma.h@mail.com", city: "Alexandria", governorate: "Alexandria", isWholesale: false },
  { name: "Farida Mostafa", email: "farida.m@mail.com", city: "Giza", governorate: "Giza", isWholesale: false },
  { name: "Yara Kamel", email: "yara.k@mail.com", city: "Cairo", governorate: "Cairo", isWholesale: false },
  { name: "Menna Rashad", email: "menna.r@mail.com", city: "Mansoura", governorate: "Dakahlia", isWholesale: false },
  { name: "Hana Sherif", email: "hana.s@mail.com", city: "Cairo", governorate: "Cairo", isWholesale: false },
  { name: "Aya Fathy", email: "aya.f@mail.com", city: "Tanta", governorate: "Gharbia", isWholesale: false },
  { name: "Dina Wagih", email: "dina.w@mail.com", city: "Cairo", governorate: "Cairo", isWholesale: true },
];

// Oldest -> newest, so seq 1..7 lines up with order numbers #WX-2835..#WX-2841.
const ORDERS: { customerName: string; status: "pending" | "shipped" | "delivered"; date: string; lines: { productName: string; qty: number }[] }[] = [
  { customerName: "Aya Fathy", status: "delivered", date: "2026-08-18", lines: [{ productName: "Peach Signature Jar", qty: 2 }] },
  { customerName: "Hana Sherif", status: "delivered", date: "2026-08-19", lines: [{ productName: "Character Candle Set", qty: 1 }] },
  { customerName: "Menna Rashad", status: "shipped", date: "2026-08-19", lines: [{ productName: "Kiwi Slice Candles", qty: 1 }, { productName: "Iced Coffee Candle", qty: 1 }] },
  { customerName: "Yara Kamel", status: "pending", date: "2026-08-20", lines: [{ productName: "Milky Way Jar", qty: 2 }] },
  { customerName: "Farida Mostafa", status: "delivered", date: "2026-08-20", lines: [{ productName: "Lotion Duo Set", qty: 1 }] },
  { customerName: "Salma Hegazy", status: "shipped", date: "2026-08-21", lines: [{ productName: "Bridal Wax Bouquet", qty: 1 }] },
  { customerName: "Nour Abdelrahman", status: "pending", date: "2026-08-21", lines: [{ productName: "Coconut Shell Candle", qty: 2 }, { productName: "The Gift Box", qty: 1 }] },
];

const PENDING_REVIEWS = [
  { name: "Rana Elsayed", stars: 5, product: "Coconut Shell Candle", quote: "Third order and it never disappoints. The scent throw fills two rooms and the shell looks gorgeous on my shelf." },
  { name: "Dina Wagih", stars: 4, product: "Cotton Candy Bouquet", quote: "Beautiful bouquet, arrived one day late but the packaging protected everything perfectly." },
  { name: "Mariam Adel", stars: 5, product: "Lavender Lotion Candle", quote: "I use it as a hand treatment every night. Please make a bigger size!" },
  { name: "Toka Emad", stars: 5, product: "The Gift Box", quote: "Sent it to my best friend in Alexandria. She sent me a voice note crying. Worth every pound." },
];

const APPROVED_REVIEWS = [
  { name: "Nour A.", stars: 5, product: "Coconut Shell Candle", quote: "The coconut candle burned for three weeks and the whole flat smelled like a holiday. Packaging alone made me cry a little." },
  { name: "Salma H.", stars: 5, product: "Bridal Wax Bouquet", quote: "Ordered a bouquet for my sister's wedding. Guests genuinely thought the peonies were real flowers." },
  { name: "Farida M.", stars: 5, product: "Lavender Lotion Candle", quote: "The lotion candle is witchcraft. Warm wax straight onto dry hands, and it smells like a spa." },
  { name: "Yara K.", stars: 4, product: "Milky Way Jar", quote: "Milky Way jar looks better in person than on the feed. Second order already placed." },
  { name: "Menna R.", stars: 5, product: "The Gift Box", quote: "Delivery to Alexandria in two days, everything wrapped like a jewellery box. Handwritten note was the sweetest touch." },
  { name: "Hana S.", stars: 5, product: "Kiwi Slice Candles", quote: "Bought the kiwi slices as a joke gift and now my mother wants a full fruit bowl." },
];

const DISCOUNTS = [
  { code: "FIRSTGLOW", type: "percent" as const, value: 10, usedCount: 318, firstOrderOnly: true, startsAt: null, endsAt: null, minSpend: null, usageLimit: null, disabled: false },
  { code: "GIFTWRAP", type: "gift_with_order" as const, value: 0, usedCount: 96, firstOrderOnly: false, startsAt: null, endsAt: new Date("2026-09-30"), minSpend: 80000, usageLimit: null, disabled: false },
  { code: "BRIDE24", type: "percent" as const, value: 15, usedCount: 41, firstOrderOnly: false, startsAt: null, endsAt: new Date("2026-09-15"), minSpend: null, usageLimit: null, disabled: false },
  { code: "RAMADAN", type: "fixed" as const, value: 15000, usedCount: 512, firstOrderOnly: false, startsAt: null, endsAt: new Date("2026-04-10"), minSpend: null, usageLimit: null, disabled: false },
  { code: "STUDIO20", type: "percent" as const, value: 20, usedCount: 0, firstOrderOnly: false, startsAt: new Date("2026-10-01"), endsAt: null, minSpend: null, usageLimit: null, disabled: false },
];

async function main() {
  console.log("Seeding Waxelle...");

  // ---- Copy the real photography we have into local uploads storage ----
  const uploadsDir = process.env.UPLOADS_DIR ?? "./uploads";
  const publicProductsDir = path.resolve(__dirname, "../../public/products");
  mkdirSync(uploadsDir, { recursive: true });
  for (const filename of REAL_IMAGES) {
    const src = path.join(publicProductsDir, filename);
    if (existsSync(src)) copyFileSync(src, path.join(uploadsDir, filename));
  }

  // ---- Settings ----
  await prisma.settings.upsert({
    where: { id: 1 },
    create: {
      id: 1,
      storeName: "Waxelle by Mahy",
      contactEmail: process.env.ADMIN_EMAIL ?? "hello@waxelle.com",
      studioAddress: "Sheikh Zayed, Giza — visits by appointment",
      flatShipping: 7000,
      freeShippingThreshold: 150000,
      deliveryCairoDays: 2,
      deliveryDeltaDays: 3,
      deliveryUpperEgyptDays: 4,
      pourDays: ["tuesday", "thursday"],
      acceptingOrders: true,
      giftNoteEnabled: true,
      codEnabled: true,
      studioPickupEnabled: false,
      lowStockAlerts: true,
      codFee: 2000,
      lowStockThreshold: 5,
    },
    update: {},
  });

  // ---- Admin user ----
  const adminEmail = (process.env.ADMIN_EMAIL ?? "mahy@waxelle.com").toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD ?? "waxelle-admin-dev";
  await prisma.adminUser.upsert({
    where: { email: adminEmail },
    create: { email: adminEmail, passwordHash: await argon2.hash(adminPassword), name: "Mahy" },
    update: {},
  });

  // ---- Products ----
  const productByName = new Map<string, { id: string }>();
  for (const p of PRODUCTS) {
    const slug = slugify(p.name);
    const product = await prisma.product.upsert({
      where: { slug },
      create: {
        slug,
        name: p.name,
        category: p.cat as ProductCategory,
        price: p.price * 100,
        scentNotes: p.note,
        description: `${p.note} — hand-poured in small batches at the Waxelle studio in Giza.`,
        burnTimeHours: 40,
        stock: p.stock,
        isLive: p.isLive,
        badge: mapBadge(p.badge),
        sortWeight: PRODUCTS.indexOf(p),
      },
      update: {},
    });
    productByName.set(p.name, product);

    const images = [p.img, p.alt].filter((img, i, arr) => REAL_IMAGES.includes(img) && arr.indexOf(img) === i);
    for (const [position, img] of images.entries()) {
      const exists = await prisma.productImage.findFirst({ where: { productId: product.id, storageKey: img } });
      if (!exists) await prisma.productImage.create({ data: { productId: product.id, storageKey: img, alt: p.name, position } });
    }
  }

  // ---- Collections ----
  for (const c of COLLECTIONS) {
    const collection = await prisma.collection.upsert({
      where: { slug: c.slug },
      create: { slug: c.slug, title: c.title, subtitle: c.subtitle || null, heroImage: c.heroImage, sortWeight: COLLECTIONS.indexOf(c) },
      update: {},
    });
    for (const [position, name] of c.productNames.entries()) {
      const product = productByName.get(name);
      if (!product) continue;
      await prisma.collectionProduct.upsert({
        where: { collectionId_productId: { collectionId: collection.id, productId: product.id } },
        create: { collectionId: collection.id, productId: product.id, position },
        update: {},
      });
    }
  }

  // ---- Customers ----
  const customerByName = new Map<string, { id: string }>();
  for (const [i, c] of CUSTOMERS.entries()) {
    const phone = `+2010${String(1000000 + i).slice(-7)}`;
    const customer = await prisma.customer.upsert({
      where: { email_phone: { email: c.email, phone } },
      create: { name: c.name, email: c.email, phone, city: c.city, governorate: c.governorate, isWholesale: c.isWholesale },
      update: {},
    });
    customerByName.set(c.name, customer);
  }

  // ---- Orders (priced through the real pricing engine for consistency) ----
  for (const o of ORDERS) {
    const customer = customerByName.get(o.customerName);
    if (!customer) continue;
    const customerRecord = await prisma.customer.findUniqueOrThrow({ where: { id: customer.id } });

    const existing = await prisma.order.findFirst({ where: { customerId: customer.id, createdAt: new Date(o.date) } });
    if (existing) continue;

    const lines = o.lines.map((l) => ({ productId: productByName.get(l.productName)!.id, qty: l.qty }));
    const priced = await priceCart(lines, {});

    const timestamps: Record<string, Date> = { createdAt: new Date(o.date) };
    if (o.status === "shipped" || o.status === "delivered") timestamps.shippedAt = new Date(o.date);
    if (o.status === "delivered") timestamps.deliveredAt = new Date(o.date);

    const created = await prisma.order.create({
      data: {
        orderNumber: "#WX-PENDING", // replaced just below once seq is known
        customerId: customer.id,
        customerName: customerRecord.name,
        customerEmail: customerRecord.email,
        customerPhone: customerRecord.phone,
        addressLine: "12 Nile Corniche",
        city: customerRecord.city ?? "Cairo",
        governorate: customerRecord.governorate ?? "Cairo",
        subtotal: priced.subtotal,
        discountTotal: 0,
        shippingTotal: priced.shippingTotal,
        codFee: 0,
        total: priced.subtotal + priced.shippingTotal,
        status: o.status,
        paymentMethod: "instapay",
        paymentStatus: o.status === "delivered" ? "paid" : "unpaid",
        estimatedShipDate: new Date(o.date),
        estimatedDeliveryWindow: null,
        createdAt: new Date(o.date),
        packedAt: new Date(o.date),
        shippedAt: timestamps.shippedAt,
        deliveredAt: timestamps.deliveredAt,
        lines: { create: priced.lines.map((l) => ({ productId: l.productId, name: l.name, unitPrice: l.unitPrice, qty: l.qty, imageKey: l.imageKey })) },
      },
    });
    await prisma.order.update({ where: { id: created.id }, data: { orderNumber: `#WX-${2834 + created.seq}` } });
    // Note: product.stock above was seeded directly to match app/admin/data.ts's
    // INVENTORY figures, which already assume these orders happened — so these
    // seed orders don't additionally decrement stock (that would double-count).
  }

  // ---- Reviews ----
  for (const r of PENDING_REVIEWS) {
    const product = productByName.get(r.product);
    if (!product) continue;
    const email = `${slugify(r.name)}@mail.com`;
    const exists = await prisma.review.findFirst({ where: { authorName: r.name, productId: product.id } });
    if (exists) continue;
    await prisma.review.create({
      data: { productId: product.id, authorName: r.name, email, rating: r.stars, body: r.quote, status: "pending" },
    });
  }
  for (const r of APPROVED_REVIEWS) {
    const product = productByName.get(r.product);
    if (!product) continue;
    const email = `${slugify(r.name)}@mail.com`;
    const exists = await prisma.review.findFirst({ where: { authorName: r.name, productId: product.id } });
    if (exists) continue;
    await prisma.review.create({
      data: { productId: product.id, authorName: r.name, email, rating: r.stars, body: r.quote, status: "approved" },
    });
  }
  // Recompute cached rating aggregates for every product with approved reviews.
  const productsWithReviews = await prisma.review.groupBy({ by: ["productId"], where: { status: "approved" } });
  for (const { productId } of productsWithReviews) {
    const agg = await prisma.review.aggregate({ where: { productId, status: "approved" }, _avg: { rating: true }, _count: { rating: true } });
    await prisma.product.update({ where: { id: productId }, data: { ratingAverage: agg._avg.rating ?? 0, ratingCount: agg._count.rating } });
  }

  // ---- Discounts ----
  for (const d of DISCOUNTS) {
    await prisma.discount.upsert({
      where: { code: d.code },
      create: d,
      update: {},
    });
  }

  console.log("Seed complete.");
  console.log(`Admin login: ${adminEmail} / ${adminPassword}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
