import type { Category, Product, Review } from "./types";

export const ALL_PRODUCTS: Product[] = [
  { name: "Coconut Shell Candle", note: "Coconut milk & vanilla", price: 320, cat: "Coconut", badge: "Best seller", img: "coconut-stand.jpg", alt: "coconut-duo.jpg" },
  { name: "Coconut Trio Set", note: "Unscented, natural wick", price: 850, cat: "Coconut", badge: "", img: "coconut-many.jpg", alt: "coconut-hand.jpg" },
  { name: "Bridal Wax Bouquet", note: "Peony, rose, gypsophila", price: 1450, cat: "Bouquets", badge: "Made to order", img: "bouquet-blue-hero.jpg", alt: "blue-rose-bouquet.jpg" },
  { name: "Cotton Candy Bouquet", note: "Sugared almond & musk", price: 1200, cat: "Bouquets", badge: "New", img: "blue-rose-bouquet.jpg", alt: "bouquet-blue-hero.jpg" },
  { name: "Milky Way Jar", note: "Amber, oud, night bloom", price: 480, cat: "Galaxy", badge: "", img: "galaxy-jar-2.jpg", alt: "galaxy-jar-2.jpg" },
  { name: "Deep Space Bowl", note: "Sea salt & cedar", price: 520, cat: "Galaxy", badge: "", img: "galaxy-jar-2.jpg", alt: "space-candle.jpg" },
  { name: "Lavender Lotion Candle", note: "Lavender dream, warms to lotion", price: 390, cat: "Lotion", badge: "New", img: "lotion-set.jpg", alt: "lotion-set.jpg" },
  { name: "Lotion Duo Set", note: "Lavender & blush rose", price: 720, cat: "Lotion", badge: "", img: "lotion-set.jpg", alt: "lotion-set.jpg" },
  { name: "Kiwi Slice Candles", note: "Green fig & citrus peel", price: 260, cat: "Novelty", badge: "", img: "kiwi-slice.jpg", alt: "fruit-tray.jpg" },
  { name: "Iced Coffee Candle", note: "Roasted coffee & cream", price: 340, cat: "Novelty", badge: "Best seller", img: "iced-coffee.jpg", alt: "fruit-tray.jpg" },
  { name: "Carved Log Candle", note: "Cedarwood & smoke", price: 430, cat: "Novelty", badge: "", img: "log-candle.jpg", alt: "beach-candle.jpg" },
  { name: "Beach In Your Palm", note: "Coconut water & sand", price: 380, cat: "Novelty", badge: "", img: "beach-candle.jpg", alt: "kiwi-slice.jpg" },
  { name: "Character Candle Set", note: "Unscented, pastel wax", price: 300, cat: "Novelty", badge: "", img: "characters.jpg", alt: "kiwi-slice.jpg" },
  { name: "Peach Signature Jar", note: "Peach blossom & amber", price: 410, cat: "Gifts", badge: "", img: "peach-jar.jpg", alt: "white-jar.jpg" },
  { name: "Valentine Whipped Jar", note: "Strawberry cream", price: 460, cat: "Gifts", badge: "Seasonal", img: "valentine-whip.jpg", alt: "white-jar.jpg" },
  { name: "The Gift Box", note: "Two candles, note, ribbon", price: 980, cat: "Gifts", badge: "", img: "giftbox.jpg", alt: "coconut-duo.jpg" },
];

export const CATEGORIES: Category[] = ["All", "Coconut", "Bouquets", "Galaxy", "Lotion", "Novelty", "Gifts"];

export const REVIEWS: Review[] = [
  { stars: "★★★★★", quote: "The coconut candle burned for three weeks and the whole flat smelled like a holiday. Packaging alone made me cry a little.", name: "Nour A.", meta: "Coconut Shell Candle", img: "coconut-hand.jpg" },
  { stars: "★★★★★", quote: "Ordered a bouquet for my sister's wedding. Guests genuinely thought the peonies were real flowers.", name: "Salma H.", meta: "Bridal Wax Bouquet", img: "bouquet-blue-hero.jpg" },
  { stars: "★★★★★", quote: "The lotion candle is witchcraft. Warm wax straight onto dry hands, and it smells like a spa.", name: "Farida M.", meta: "Lavender Lotion Candle", img: "lotion-set.jpg" },
  { stars: "★★★★☆", quote: "Milky Way jar looks better in person than on the feed. Second order already placed.", name: "Yara K.", meta: "Milky Way Jar", img: "galaxy-jar-2.jpg" },
  { stars: "★★★★★", quote: "Delivery to Alexandria in two days, everything wrapped like a jewellery box. Handwritten note was the sweetest touch.", name: "Menna R.", meta: "The Gift Box", img: "giftbox.jpg" },
  { stars: "★★★★★", quote: "Bought the kiwi slices as a joke gift and now my mother wants a full fruit bowl.", name: "Hana S.", meta: "Kiwi Slice Candles", img: "kiwi-slice.jpg" },
];
