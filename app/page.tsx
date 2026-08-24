import { About } from "./storefront/About";
import { Collections } from "./storefront/Collections";
import { Contact } from "./storefront/Contact";
import { cormorant, jost } from "./storefront/fonts";
import { Footer } from "./storefront/Footer";
import { Header } from "./storefront/Header";
import { Hero } from "./storefront/Hero";
import { Marquee } from "./storefront/Marquee";
import { Reels } from "./storefront/Reels";
import { Reviews } from "./storefront/Reviews";
import { Shop } from "./storefront/Shop";
import { colors, sans } from "./storefront/theme";

export default function Home() {
  return (
    <div
      className={`${cormorant.variable} ${jost.variable}`}
      style={{ background: colors.bg, color: colors.ink, fontFamily: sans, WebkitFontSmoothing: "antialiased" }}
    >
      <Header />
      <Hero />
      <Marquee />
      <Collections />
      <Reels />
      <Shop />
      <Reviews />
      <About />
      <Contact />
      <Footer />
    </div>
  );
}
