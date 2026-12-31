import Link from "next/link";
import { Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import type { Product, Settings } from "@/lib/schemas";
import { normalisePkMobile } from "@/lib/format";
import { Logo } from "./brand";

const pending = "to be added";

export function Footer({ settings, products }: { settings: Settings; products: Product[] }) {
  const whatsapp = normalisePkMobile(settings.whatsapp);
  const socials = [["Instagram", settings.instagram], ["TikTok", settings.tiktok], ["Facebook", settings.facebook]];
  const heading = "mb-4 font-display text-lg font-bold";
  const item = "inline-flex min-h-9 items-center hover:underline underline-offset-4";
  return (
    <footer className="bg-black pb-10 pt-20 text-ivory/85">
      <div className="wrap">
        <div className="grid gap-12 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1.3fr]">
          <div>
            <Logo className="h-9 w-auto text-champagne" />
            <p className="mt-6 max-w-xs">Extrait de parfum in 50 ml bottles. Made for people who want to be known by more than their name.</p>
          </div>
          <nav aria-label="Shop">
            <h2 className={heading}>Collection</h2>
            <ul>
              {products.slice(0, 6).map((p) => <li key={p.id}><Link className={item} href={`/perfume/${p.slug}`}>{p.name}</Link></li>)}
              <li><Link className={item} href="/collection">All perfumes</Link></li>
            </ul>
          </nav>
          <nav aria-label="Help">
            <h2 className={heading}>Help</h2>
            <ul>
              <li><Link className={item} href="/track">Track an order</Link></li>
              <li><Link className={item} href="/discover">Discover your scent</Link></li>
              <li><Link className={item} href="/story">Our story</Link></li>
              <li><Link className={item} href="/contact">Contact us</Link></li>
              <li><Link className={item} href="/policies/shipping">Shipping and returns</Link></li>
            </ul>
          </nav>
          <div>
            <h2 className={heading}>Contact</h2>
            <ul className="space-y-1">
              {[
                { Icon: Mail, name: "Email", value: settings.email, href: `mailto:${settings.email}` },
                { Icon: Phone, name: "Phone", value: settings.phone, href: `tel:${settings.phone.replace(/[^\d+]/g, "")}` },
                { Icon: MessageCircle, name: "WhatsApp", value: settings.whatsapp, href: `https://wa.me/${whatsapp?.slice(1)}` },
                { Icon: MapPin, name: "Address", value: settings.address, href: null },
              ].map(({ Icon, name, value, href }) => (
                <li key={name} className="flex min-h-9 items-center gap-3">
                  <Icon size={17} strokeWidth={1.4} aria-hidden className="shrink-0 text-champagne" />
                  {value && href ? <a href={href} className="hover:underline">{name === "WhatsApp" ? "Message on WhatsApp" : value}</a> : <span>{value || <span className="text-ivory/60">{name} {pending}</span>}</span>}
                </li>
              ))}
            </ul>
            <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1">
              {socials.map(([name, url]) => (
                <li key={name}>{url ? <a className={item} href={url} target="_blank" rel="noopener noreferrer">{name}</a> : <span className="text-ivory/60">{name} {pending}</span>}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className="mt-16 flex flex-wrap items-center justify-between gap-x-8 gap-y-2 border-t border-ivory/20 pt-6 text-[0.95rem]">
          <p>© {new Date().getFullYear()} DENOVA</p>
          <ul className="flex flex-wrap gap-x-7">
            <li><Link className={item} href="/policies/privacy">Privacy policy</Link></li>
            <li><Link className={item} href="/policies/terms">Terms and conditions</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
