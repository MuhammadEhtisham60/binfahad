import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import ContactForm from "@/components/home/ContactForm";
import { site } from "@/config/site";
import { supportLink } from "@/lib/whatsapp";

export const metadata = {
  title: "Contact Us",
  description: "Contact BinFahad Fabric's on WhatsApp +923431790676 for orders, fabric inquiries and customer support.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <section className="bg-smoke pt-32 lg:pt-44 pb-24">
      <div className="container-x">
        <p className="eyebrow mb-3">Get in Touch</p>
        <h1 className="h-display text-5xl sm:text-6xl lg:text-7xl mb-14">Contact Us</h1>
        <div className="grid lg:grid-cols-2 gap-14 lg:gap-24">
          <div>
            <div className="bg-ink text-smoke p-8 lg:p-10">
              <h2 className="font-serif text-3xl mb-3">Order &amp; Support on WhatsApp</h2>
              <p className="text-smoke/70 mb-6">The fastest way to reach us – ask about fabrics, availability or your order.</p>
              <a href={supportLink()} target="_blank" rel="noopener noreferrer" className="btn btn-primary"><MessageCircle size={16} /> Chat on WhatsApp</a>
            </div>
            <ul className="mt-10 space-y-6">
              <li className="flex gap-4"><Phone className="text-bordeaux" /><div><p className="label !mb-1">Phone / WhatsApp</p><a href={`tel:${site.whatsapp.international}`} className="text-lg hover:text-bordeaux">{site.whatsapp.local}</a></div></li>
              <li className="flex gap-4"><Mail className="text-bordeaux" /><div><p className="label !mb-1">Email</p><a href={`mailto:${site.email}`} className="text-lg hover:text-bordeaux">{site.email}</a></div></li>
              <li className="flex gap-4"><MapPin className="text-bordeaux" /><div><p className="label !mb-1">Location</p><p className="text-lg">{site.address}</p></div></li>
            </ul>
          </div>
          <div>
            <h2 className="font-serif text-3xl mb-6">Send a Message</h2>
            <ContactForm />
          </div>
        </div>
      </div>
    </section>
  );
}
