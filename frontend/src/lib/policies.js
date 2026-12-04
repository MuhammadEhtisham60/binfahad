import { notFound } from "next/navigation";

export const POLICIES = {
  "privacy-policy": {
    title: "Privacy Policy",
    sections: [
      ["Information We Collect", "When you place an order or contact us, we collect your name, phone number, WhatsApp number, delivery address and order details. If you subscribe to our newsletter we store your email address."],
      ["How We Use It", "We use your information only to process and deliver your orders, communicate with you about them, provide customer support and, if you subscribed, share news about new arrivals and offers."],
      ["Sharing", "We do not sell your personal information. We share delivery details with courier partners solely to fulfil your order."],
      ["Your Choices", "You may ask us to update or delete your information, or unsubscribe from our newsletter, at any time by contacting us on WhatsApp at +923431790676."],
    ],
  },
  "terms-and-conditions": {
    title: "Terms & Conditions",
    sections: [
      ["Orders", "Placing an order through the website does not confirm it. An order is submitted when you send the pre-filled WhatsApp message to us, and is confirmed once our team acknowledges it."],
      ["Pricing & Availability", "All prices are in Pakistani Rupees (PKR). Prices and stock may change without notice. Delivery charges are shown at checkout."],
      ["Colors", "Fabric colors may appear slightly different on screen due to display settings."],
      ["Contact", "For any questions about these terms, contact us on WhatsApp at +923431790676."],
    ],
  },
  "return-exchange-policy": {
    title: "Return & Exchange Policy",
    sections: [
      ["Eligibility", "Please inspect your fabric on delivery. If you receive a damaged or incorrect item, contact us on WhatsApp promptly with photos and your order number."],
      ["Condition", "Items for exchange must be unused, uncut and in their original packaging."],
      ["Process", "Once we review your request we will arrange an exchange or resolution. Fabric that has been cut or stitched cannot be returned."],
      ["Note", "This is a general policy template – please review and adjust the specific time limits and conditions to match your business before launch."],
    ],
  },
};

export function generateStaticParams() {
  return Object.keys(POLICIES).map((slug) => ({ slug }));
}
export async function policyMeta(slug) {
  const p = POLICIES[slug];
  return p ? { title: p.title, alternates: { canonical: `/${slug}` } } : {};
}
export function PolicyPage({ slug }) {
  const p = POLICIES[slug];
  if (!p) notFound();
  return (
    <section className="bg-smoke pt-32 lg:pt-44 pb-24">
      <div className="container-x max-w-3xl">
        <p className="eyebrow mb-3">BinFahad Fabric&apos;s</p>
        <h1 className="h-display text-5xl lg:text-6xl mb-12">{p.title}</h1>
        {p.sections.map(([h, t]) => (
          <div key={h} className="mb-8"><h2 className="font-serif text-2xl mb-2">{h}</h2><p className="text-stone leading-relaxed">{t}</p></div>
        ))}
      </div>
    </section>
  );
}
