import { CartProvider } from "./CartProvider";
import Header from "./Header";
import CartDrawer from "./CartDrawer";
import { Footer } from "./Sections";
import MetaPixel from "./MetaPixel";

export default function ShopChrome({ children }: { children: React.ReactNode }) {
  return (
    <CartProvider>
      <div className="shop-body">
        <Header />
        <main>{children}</main>
        <Footer />
        <CartDrawer />
        <MetaPixel />
      </div>
    </CartProvider>
  );
}
