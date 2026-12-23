import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { taka } from "@/lib/format";
import { normalizePhone } from "@/lib/phone";
import type { SiteInfo } from "@/services/catalog";

const Facebook = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M22 12a10 10 0 1 0-11.56 9.88v-6.99H7.9V12h2.54V9.8c0-2.5 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.47h-1.26c-1.24 0-1.63.77-1.63 1.56V12h2.78l-.44 2.89h-2.34v6.99A10 10 0 0 0 22 12z" /></svg>
);
const Youtube = ({ size = 20 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8zM9.6 15.6V8.4l6.2 3.6-6.2 3.6z" /></svg>
);

export function Footer({ site, categories }: { site: SiteInfo; categories: { slug: string; nameBn: string }[] }) {
  const wa = normalizePhone(site.whatsapp);
  const waLink = wa.length === 11 ? `https://wa.me/880${wa.slice(1)}` : "";
  const contact = [
    site.address && { Icon: MapPin, text: site.address },
    site.phone && { Icon: Phone, text: site.phone, href: `tel:${normalizePhone(site.phone) || site.phone}` },
    waLink && { Icon: MessageCircle, text: `WhatsApp: ${site.whatsapp}`, href: waLink },
    site.email && { Icon: Mail, text: site.email, href: `mailto:${site.email}` },
  ].filter(Boolean) as { Icon: typeof Phone; text: string; href?: string }[];

  return (
    <footer className="border-t border-line bg-white pb-24 md:pb-0">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 md:grid-cols-3">
        <div>
          <Image src="/brand/logo.png" alt={site.businessName} width={160} height={108} className="h-auto w-32" />
          {contact.length > 0 && (
            <ul className="mt-4 space-y-2 text-sm">
              {contact.map(({ Icon, text, href }) => (
                <li key={text} className="flex gap-2"><Icon size={18} className="mt-0.5 shrink-0 text-brand" aria-hidden />{href ? <a href={href} className="hover:underline">{text}</a> : <span>{text}</span>}</li>
              ))}
            </ul>
          )}
          {(site.facebook || site.youtube) && (
            <div className="mt-3 flex gap-2">
              {site.facebook && <a href={site.facebook} target="_blank" rel="noopener noreferrer" aria-label="Facebook" className="flex size-11 items-center justify-center rounded-full bg-mint text-brand"><Facebook /></a>}
              {site.youtube && <a href={site.youtube} target="_blank" rel="noopener noreferrer" aria-label="YouTube" className="flex size-11 items-center justify-center rounded-full bg-mint text-brand"><Youtube /></a>}
            </div>
          )}
        </div>
        <div>
          <h2 className="mb-2 font-semibold">ক্যাটাগরি</h2>
          <ul className="space-y-1 text-sm">
            {categories.map((c) => (<li key={c.slug}><Link className="flex min-h-9 items-center hover:text-brand" href={`/category/${c.slug}`}>{c.nameBn}</Link></li>))}
            <li><Link className="flex min-h-9 items-center hover:text-brand" href="/track">অর্ডার ট্র্যাক করুন</Link></li>
          </ul>
        </div>
        <div>
          <h2 className="mb-2 font-semibold">ডেলিভারি ও পেমেন্ট</h2>
          <ul className="space-y-1 text-sm">
            {site.zones.map((z) => (
              <li key={z.name}>{z.isDefault && !z.districts.length ? "সারা দেশে" : z.name}: {taka(z.charge)}{z.eta ? ` (${z.eta})` : ""}{z.freeAbove ? ` · ${taka(z.freeAbove)} এর বেশি কিনলে ফ্রি` : ""}</li>
            ))}
            <li>পেমেন্ট: ক্যাশ অন ডেলিভারি</li>
          </ul>
        </div>
      </div>
      <p className="border-t border-line py-4 text-center text-xs text-muted">© {new Date().getFullYear()} {site.businessName}</p>
    </footer>
  );
}
