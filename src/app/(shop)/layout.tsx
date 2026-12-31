import { Drawers } from "@/components/drawers";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { Intro } from "@/components/intro";
import { ShopProvider } from "@/components/providers";
import { getStore } from "@/server/catalogue";

export const revalidate = 300;

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const { products, settings, live } = await getStore();
  return (
    <ShopProvider products={products} settings={settings} live={live}>
      <Intro />
      <a href="#main" className="btn btn-champagne fixed left-4 top-4 z-[60] -translate-y-24 focus:translate-y-0">Skip to content</a>
      <Header />
      <main id="main" tabIndex={-1} className="outline-none">{children}</main>
      <Footer settings={settings} products={products} />
      <Drawers />
    </ShopProvider>
  );
}
