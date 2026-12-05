import { CartProvider } from "@/context/CartContext";
import SmoothScroll from "@/components/animation/SmoothScroll";
import AnnouncementBar from "@/components/layout/AnnouncementBar";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import WhatsAppFloat from "@/components/layout/WhatsAppFloat";
import CartToast from "@/components/cart/CartToast";
import { fetchCategories } from "@/lib/backend-api";

export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }) {
  const categories = (await fetchCategories()).slice(0, 6).map(({ slug, name }) => ({ slug, name }));
  return (
    <CartProvider>
      <SmoothScroll />
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:z-[100] focus:bg-smoke focus:p-3">Skip to content</a>
      <AnnouncementBar />
      <Header categories={categories} />
      <main id="main">{children}</main>
      <Footer categories={categories} />
      <WhatsAppFloat />
      <CartToast />
    </CartProvider>
  );
}
