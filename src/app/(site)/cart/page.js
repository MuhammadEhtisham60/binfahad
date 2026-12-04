import CartView from "@/components/cart/CartView";

export const metadata = { title: "Shopping Bag", robots: { index: false } };

export default function CartPage() {
  return (
    <section className="bg-smoke pt-32 lg:pt-40 pb-24 min-h-[80vh]">
      <div className="container-x">
        <h1 className="font-serif text-5xl lg:text-6xl mb-12">Shopping Bag</h1>
        <CartView />
      </div>
    </section>
  );
}
