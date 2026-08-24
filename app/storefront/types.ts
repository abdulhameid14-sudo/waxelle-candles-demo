export type Category = "All" | "Coconut" | "Bouquets" | "Galaxy" | "Lotion" | "Novelty" | "Gifts";

export interface Product {
  name: string;
  note: string;
  price: number;
  cat: Exclude<Category, "All">;
  badge: string;
  img: string;
  alt: string;
}

export interface Review {
  stars: string;
  quote: string;
  name: string;
  meta: string;
  img: string;
}
