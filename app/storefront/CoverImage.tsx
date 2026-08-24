import type { CSSProperties } from "react";
import { serif } from "./theme";

const PLACEHOLDER_TONES: Record<string, [string, string]> = {
  coconut: ["#EFE6D6", "#D9C08A"],
  bouquets: ["#EFE1E6", "#D9A8B4"],
  galaxy: ["#E4E1EF", "#A89AD9"],
  lotion: ["#E6EFEA", "#9ABBA8"],
  novelty: ["#EFE8DC", "#C9A66B"],
  gifts: ["#EFE6D6", "#D9C08A"],
};

interface CoverImageProps {
  /** A full image URL from the API, or null/undefined if we have no real photo for this item. */
  src: string | null | undefined;
  alt: string;
  style?: CSSProperties;
  category?: string;
  variant?: "cover" | "avatar";
}

export function CoverImage({ src, alt, style, category, variant = "cover" }: CoverImageProps) {
  const base: CSSProperties =
    variant === "avatar"
      ? { width: 44, height: 44, borderRadius: "50%", objectFit: "cover", flexShrink: 0, ...style }
      : { position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", ...style };

  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} style={base} />;
  }

  const [from, to] = PLACEHOLDER_TONES[category?.toLowerCase() ?? ""] ?? ["#EDE3D3", "#D9C08A"];
  return (
    <div
      aria-hidden
      style={{
        ...base,
        background: `linear-gradient(135deg, ${from}, ${to})`,
        display: "grid",
        placeItems: "center",
        color: "rgba(42,33,24,.4)",
        fontFamily: serif,
        fontSize: variant === "avatar" ? 18 : "clamp(22px, 5vw, 56px)",
      }}
    >
      {alt.charAt(0).toUpperCase()}
    </div>
  );
}
