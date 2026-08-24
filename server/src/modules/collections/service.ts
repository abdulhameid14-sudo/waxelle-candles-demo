import { ApiError } from "../../shared/http.js";
import { hasRealImage } from "../../shared/known-images.js";
import { prisma } from "../../shared/prisma.js";
import { storage } from "../../shared/storage.js";
import { toProductSummary } from "../products/service.js";

function heroImageUrl(key: string): string | null {
  return hasRealImage(key) ? storage.url(key) : null;
}

export async function listCollections() {
  const collections = await prisma.collection.findMany({
    orderBy: { sortWeight: "asc" },
    include: { _count: { select: { products: true } } },
  });
  return collections.map((c) => ({
    slug: c.slug,
    title: c.title,
    subtitle: c.subtitle,
    heroImage: heroImageUrl(c.heroImage),
    productCount: c._count.products,
  }));
}

export async function getCollectionBySlug(slug: string) {
  const collection = await prisma.collection.findUnique({
    where: { slug },
    include: {
      products: {
        orderBy: { position: "asc" },
        include: { product: { include: { images: { orderBy: { position: "asc" } }, variants: true } } },
      },
    },
  });
  if (!collection) throw ApiError.notFound("We couldn't find that collection.");
  return {
    slug: collection.slug,
    title: collection.title,
    subtitle: collection.subtitle,
    heroImage: heroImageUrl(collection.heroImage),
    products: collection.products
      .filter((cp) => cp.product.isLive && !cp.product.deletedAt)
      .map((cp) => toProductSummary(cp.product)),
  };
}
