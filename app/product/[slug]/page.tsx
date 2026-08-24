import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Footer } from "../../storefront/Footer";
import { fonts } from "../../storefront/fonts-wrapper";
import { Header } from "../../storefront/Header";
import { ErrorNote } from "../../storefront/Skeleton";
import { colors, sans } from "../../storefront/theme";
import { ApiClientError, getProduct, type ProductDetail } from "../../lib/api";
import { ProductPageClient } from "./ProductPageClient";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  try {
    // Next dedupes identical fetch() calls within one request, so this
    // doesn't cost a second round-trip on top of the one in the page
    // component below.
    const product = await getProduct(slug);
    const description = product.description || `${product.name} — hand-poured by Waxelle.`;
    return {
      title: product.name,
      description,
      openGraph: { title: product.name, description, images: product.image ? [product.image] : undefined },
    };
  } catch {
    return { title: "Candle not found" };
  }
}

async function loadProduct(slug: string): Promise<ProductDetail | string> {
  try {
    return await getProduct(slug);
  } catch (err) {
    // A real "this candle never existed" gets a real 404 — a transient
    // failure (backend unreachable, etc.) still degrades gracefully
    // instead of being mistaken for one.
    if (err instanceof ApiClientError && err.status === 404) {
      notFound();
    }
    return err instanceof Error ? err.message : "Couldn't load that candle.";
  }
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const result = await loadProduct(slug);

  if (typeof result === "string") {
    return (
      <div className={fonts} style={{ background: colors.bg, color: colors.ink, fontFamily: sans, minHeight: "60vh" }}>
        <Header />
        <div className="wx-section" style={{ padding: "60px 56px" }}>
          <ErrorNote message={result} />
        </div>
        <Footer />
      </div>
    );
  }

  return <ProductPageClient product={result} />;
}
