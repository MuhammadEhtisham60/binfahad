import OrderSuccess from "@/components/cart/OrderSuccess";

export const metadata = { title: "Confirm Your Order", robots: { index: false } };

export default function Page() {
  return (
    <section className="bg-smoke pt-32 lg:pt-40 pb-24 min-h-[80vh]">
      <div className="container-x"><OrderSuccess /></div>
    </section>
  );
}
