import Link from "next/link";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import Logo from "./Logo";
import { site } from "@/config/site";
import { supportLink } from "@/lib/whatsapp";

const SocialIcon = ({ d, label, href }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label}
    className="w-10 h-10 border border-taupe/40 grid place-items-center text-taupe hover:bg-bordeaux hover:text-smoke hover:border-bordeaux transition-colors">
    <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
  </a>
);

export default function Footer({ categories }) {
  const col = "text-sm text-smoke/70 hover:text-taupe transition-colors";
  return (
    <footer className="bg-ink text-smoke mt-0">
      <div className="rule-gold" />
      <div className="container-x py-16 grid gap-12 md:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1.3fr]">
        <div>
          <Logo />
          <p className="mt-6 text-sm text-smoke/70 leading-relaxed max-w-sm">{site.description}</p>
          <p className="mt-4 font-serif italic text-taupe text-lg">{site.tagline}</p>
          <div className="flex gap-3 mt-6">
            <SocialIcon label="Instagram" href={site.social.instagram} d="M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm5 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm5.5-1.5h.01" />
            <SocialIcon label="Facebook" href={site.social.facebook} d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
            <SocialIcon label="TikTok" href={site.social.tiktok} d="M16 3a5 5 0 0 0 5 5v3a8 8 0 0 1-5-1.7V16a6 6 0 1 1-6-6v3.2A3 3 0 1 0 13 16V3z" />
            <SocialIcon label="WhatsApp" href={site.whatsapp.url} d="M3 21l1.7-5A8.5 8.5 0 1 1 8 19.3L3 21zm6-12c0 3 3 6 6 6l1.5-1.5-2-1-1 .8c-1-.4-2-1.4-2.4-2.4l.8-1-1-2z" />
          </div>
        </div>
        <div>
          <h3 className="eyebrow mb-5">Quick Links</h3>
          <ul className="space-y-3">
            {[["Home", "/"], ["Shop All", "/shop"], ["About Us", "/about"], ["Contact", "/contact"], ["My Bag", "/cart"]].map(([l, h]) => (
              <li key={h}><Link href={h} className={col}>{l}</Link></li>
            ))}
          </ul>
          <h3 className="eyebrow mt-8 mb-5">Policies</h3>
          <ul className="space-y-3">
            <li><Link href="/privacy-policy" className={col}>Privacy Policy</Link></li>
            <li><Link href="/terms-and-conditions" className={col}>Terms &amp; Conditions</Link></li>
            <li><Link href="/return-exchange-policy" className={col}>Return &amp; Exchange Policy</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="eyebrow mb-5">Collections</h3>
          <ul className="space-y-3">
            {categories.map((c) => <li key={c.slug}><Link href={`/collections/${c.slug}`} className={col}>{c.name}</Link></li>)}
          </ul>
        </div>
        <div>
          <h3 className="eyebrow mb-5">Contact</h3>
          <ul className="space-y-4 text-sm text-smoke/80">
            <li className="flex gap-3"><Phone size={16} className="text-taupe mt-0.5 shrink-0" /><a href={`tel:${site.whatsapp.international}`} className="hover:text-taupe">{site.whatsapp.local}</a></li>
            <li className="flex gap-3"><MessageCircle size={16} className="text-taupe mt-0.5 shrink-0" /><a href={supportLink()} target="_blank" rel="noopener noreferrer" className="hover:text-taupe">WhatsApp: {site.whatsapp.international}</a></li>
            <li className="flex gap-3"><Mail size={16} className="text-taupe mt-0.5 shrink-0" /><a href={`mailto:${site.email}`} className="hover:text-taupe">{site.email}</a></li>
            <li className="flex gap-3"><MapPin size={16} className="text-taupe mt-0.5 shrink-0" /><span>{site.address}</span></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-taupe/15">
        <div className="container-x py-6 flex flex-col sm:flex-row justify-between gap-2 text-xs text-smoke/50">
          <p>© {new Date().getFullYear()} {site.name}. All rights reserved.</p>
          <p>Founded by Fahad Afzal · Premium Men&apos;s Unstitched Fabrics</p>
        </div>
      </div>
    </footer>
  );
}
