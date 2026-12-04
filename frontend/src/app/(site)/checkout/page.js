import CheckoutForm from "@/components/cart/CheckoutForm";

export const metadata = { title: "Checkout", robots: { index: false } };

export default function CheckoutPage() {
  return (
    <section className="bg-smoke pt-32 lg:pt-40 pb-24 min-h-[80vh]">
      <div className="container-x">
        <h1 className="font-serif text-5xl lg:text-6xl mb-12">Checkout</h1>
        <CheckoutForm />
      </div>
    </section>
  );
}
