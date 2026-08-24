import type { Product, ProductImage, ProductVariant } from "@prisma/client";
import { ApiError } from "../../shared/http.js";
import type { Pagination } from "../../shared/http.js";
import { prisma } from "../../shared/prisma.js";
import { ALLOWED_IMAGE_TYPES, storage } from "../../shared/storage.js";
import { pickChanged, writeAuditLog } from "../../shared/audit.js";

type ProductWithMedia = Product & { images: ProductImage[]; variants: ProductVariant[] };

export function toProductSummary(product: ProductWithMedia) {
  const [first, second] = product.images;
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    category: product.category,
    price: product.price,
    compareAtPrice: product.compareAtPrice,
    badge: product.badge,
    image: first ? storage.url(first.storageKey) : null,
    altImage: second ? storage.url(second.storageKey) : first ? storage.url(first.storageKey) : null,
    ratingAverage: product.ratingAverage,
    ratingCount: product.ratingCount,
    inStock: product.stock > 0,
    isLive: product.isLive,
  };
}

export function toProductDetail(product: ProductWithMedia) {
  return {
    ...toProductSummary(product),
    scentNotes: product.scentNotes,
    description: product.description,
    burnTimeHours: product.burnTimeHours,
    stock: product.stock,
    images: product.images.map((i) => ({ url: storage.url(i.storageKey), alt: i.alt })),
    variants: product.variants.map((v) => ({ id: v.id, name: v.name, priceDelta: v.priceDelta, stock: v.stock })),
  };
}

const SORTS = {
  featured: [{ sortWeight: "asc" as const }, { createdAt: "desc" as const }],
  price_asc: [{ price: "asc" as const }],
  price_desc: [{ price: "desc" as const }],
  newest: [{ createdAt: "desc" as const }],
};

export async function listPublicProducts(opts: { category?: string; sort?: keyof typeof SORTS; pagination: Pagination }) {
  const where = {
    isLive: true,
    deletedAt: null,
    ...(opts.category && opts.category !== "all" ? { category: opts.category as Product["category"] } : {}),
  };
  const orderBy = SORTS[opts.sort ?? "featured"];
  const [rows, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy,
      skip: opts.pagination.skip,
      take: opts.pagination.take,
      include: { images: { orderBy: { position: "asc" } }, variants: true },
    }),
    prisma.product.count({ where }),
  ]);
  return { rows: rows.map(toProductSummary), total };
}

export async function getPublicProductBySlug(slug: string) {
  const product = await prisma.product.findUnique({
    where: { slug },
    include: { images: { orderBy: { position: "asc" } }, variants: true },
  });
  if (!product || product.deletedAt || !product.isLive) {
    throw ApiError.notFound("We couldn't find that candle.");
  }
  const related = await prisma.product.findMany({
    where: { category: product.category, isLive: true, deletedAt: null, id: { not: product.id } },
    take: 4,
    include: { images: { orderBy: { position: "asc" } }, variants: true },
  });
  return { ...toProductDetail(product), related: related.map(toProductSummary) };
}

// ---------- Admin ----------

export async function listAdminProducts(pagination: Pagination) {
  const [rows, total] = await Promise.all([
    prisma.product.findMany({
      where: { deletedAt: null },
      orderBy: { updatedAt: "desc" },
      skip: pagination.skip,
      take: pagination.take,
      include: { images: { orderBy: { position: "asc" } }, variants: true },
    }),
    prisma.product.count({ where: { deletedAt: null } }),
  ]);
  return { rows: rows.map(toProductDetail), total };
}

export interface ProductInput {
  slug: string;
  name: string;
  category: Product["category"];
  price: number;
  compareAtPrice?: number | null;
  scentNotes: string;
  description: string;
  burnTimeHours?: number | null;
  stock: number;
  badge?: Product["badge"] | null;
  sortWeight?: number;
}

export async function createProduct(adminUserId: string, input: ProductInput) {
  const product = await prisma.product.create({ data: input, include: { images: true, variants: true } });
  await writeAuditLog({ adminUserId, action: "create", entity: "Product", entityId: product.id, after: input });
  return toProductDetail(product);
}

export async function updateProduct(adminUserId: string, id: string, input: Partial<ProductInput>) {
  const before = await prisma.product.findUnique({ where: { id } });
  if (!before) throw ApiError.notFound();
  const product = await prisma.product.update({ where: { id }, data: input, include: { images: true, variants: true } });
  await writeAuditLog({ adminUserId, action: "update", entity: "Product", entityId: id, before: pickChanged(before, input), after: input });
  return toProductDetail(product);
}

export async function deleteProduct(adminUserId: string, id: string) {
  const before = await prisma.product.findUnique({ where: { id } });
  if (!before) throw ApiError.notFound();
  await prisma.product.update({ where: { id }, data: { deletedAt: new Date(), isLive: false } });
  await writeAuditLog({ adminUserId, action: "delete", entity: "Product", entityId: id, before });
}

export async function setProductLive(adminUserId: string, id: string, isLive: boolean) {
  const before = await prisma.product.findUnique({ where: { id } });
  if (!before) throw ApiError.notFound();
  const product = await prisma.product.update({ where: { id }, data: { isLive }, include: { images: true, variants: true } });
  await writeAuditLog({ adminUserId, action: "set_live", entity: "Product", entityId: id, before: { isLive: before.isLive }, after: { isLive } });
  return toProductDetail(product);
}

export async function setProductStock(adminUserId: string, id: string, stock: number) {
  const before = await prisma.product.findUnique({ where: { id } });
  if (!before) throw ApiError.notFound();
  const product = await prisma.product.update({ where: { id }, data: { stock }, include: { images: true, variants: true } });
  await writeAuditLog({ adminUserId, action: "set_stock", entity: "Product", entityId: id, before: { stock: before.stock }, after: { stock } });
  return toProductDetail(product);
}

export interface ProductVariantInput {
  name: string;
  priceDelta?: number;
  stock?: number;
}

export async function createProductVariant(adminUserId: string, productId: string, input: ProductVariantInput) {
  const product = await prisma.product.findUnique({ where: { id: productId } });
  if (!product) throw ApiError.notFound();
  const variant = await prisma.productVariant.create({
    data: { productId, name: input.name, priceDelta: input.priceDelta ?? 0, stock: input.stock ?? 0 },
  });
  await writeAuditLog({ adminUserId, action: "add_variant", entity: "Product", entityId: productId, after: variant });
  const updated = await prisma.product.findUniqueOrThrow({ where: { id: productId }, include: { images: true, variants: true } });
  return toProductDetail(updated);
}

export async function updateProductVariant(adminUserId: string, productId: string, variantId: string, input: Partial<ProductVariantInput>) {
  const before = await prisma.productVariant.findUnique({ where: { id: variantId } });
  if (!before || before.productId !== productId) throw ApiError.notFound();
  await prisma.productVariant.update({ where: { id: variantId }, data: input });
  await writeAuditLog({ adminUserId, action: "update_variant", entity: "Product", entityId: productId, before: pickChanged(before, input), after: input });
  const updated = await prisma.product.findUniqueOrThrow({ where: { id: productId }, include: { images: true, variants: true } });
  return toProductDetail(updated);
}

export async function deleteProductVariant(adminUserId: string, productId: string, variantId: string) {
  const before = await prisma.productVariant.findUnique({ where: { id: variantId } });
  if (!before || before.productId !== productId) throw ApiError.notFound();
  await prisma.productVariant.delete({ where: { id: variantId } });
  await writeAuditLog({ adminUserId, action: "delete_variant", entity: "Product", entityId: productId, before });
  const updated = await prisma.product.findUniqueOrThrow({ where: { id: productId }, include: { images: true, variants: true } });
  return toProductDetail(updated);
}

export async function addProductImage(
  adminUserId: string,
  productId: string,
  file: { buffer: Buffer; filename: string; mimetype: string },
) {
  const product = await prisma.product.findUnique({ where: { id: productId }, include: { images: true } });
  if (!product) throw ApiError.notFound();
  if (!(ALLOWED_IMAGE_TYPES as readonly string[]).includes(file.mimetype)) {
    throw ApiError.badRequest(`Unsupported file type "${file.mimetype}" — upload a JPEG, PNG, WebP, or GIF image.`);
  }
  const key = await storage.put(file.buffer, { filename: file.filename, contentType: file.mimetype });
  const image = await prisma.productImage.create({
    data: { productId, storageKey: key, alt: product.name, position: product.images.length },
  });
  await writeAuditLog({ adminUserId, action: "add_image", entity: "Product", entityId: productId, after: { storageKey: key } });
  return { url: storage.url(image.storageKey), alt: image.alt };
}

export async function deleteProductImage(adminUserId: string, productId: string, imageId: string) {
  const image = await prisma.productImage.findFirst({ where: { id: imageId, productId } });
  if (!image) throw ApiError.notFound();
  await prisma.productImage.delete({ where: { id: image.id } });
  // storageKey is content-hashed and can be shared across rows (e.g. the
  // same photo reused for two products) — only remove the underlying file
  // once nothing else references it.
  const stillReferenced = await prisma.productImage.findFirst({ where: { storageKey: image.storageKey } });
  if (!stillReferenced) await storage.remove(image.storageKey);
  await writeAuditLog({ adminUserId, action: "delete_image", entity: "Product", entityId: productId, before: { storageKey: image.storageKey } });
}
