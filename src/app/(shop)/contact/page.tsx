import type { Metadata } from "next";
import { ContactForm } from "@/components/contact-form";
import { normalisePkMobile } from "@/lib/format";
import { getStore } from "@/server/catalogue";

export const metadata: Metadata = {
  title: "Contact",
  description: "Ask DENOVA about a perfume, an order or a delivery.",
  alternates: { canonical: "/contact" },
};

export default async function ContactPage() {
  const { settings: s } = await getStore();
  const whatsapp = normalisePkMobile(s.whatsapp);
  const rows = [
    ["Email", s.email, s.email && `mailto:${s.email}`],
    ["Phone", s.phone, s.phone && `tel:${s.phone.replace(/[^\d+]/g, "")}`],
    ["WhatsApp", s.whatsapp, whatsapp && `https://wa.me/${whatsapp.slice(1)}`],
    ["Address", s.address, null],
  ] as const;
  return (
    <div className="wrap grid gap-16 pb-28 pt-32 md:pt-40 lg:grid-cols-2 lg:gap-24">
      <div>
        <h1 className="display-xl">Talk to us</h1>
        <p className="mt-6 max-w-md text-lg">Unsure between two perfumes, or waiting on a delivery? Write to us and a person will read it.</p>
        <dl className="mt-12 max-w-md border-t border-ink/30">
          {rows.map(([name, value, href]) => (
            <div key={name} className="grid grid-cols-[7rem_1fr] border-b border-ink/30 py-4"><dt>{name}</dt><dd className="break-words font-medium">{value ? (href ? <a className="link" href={href}>{value}</a> : value) : <span className="font-normal text-ink/75">To be added</span>}</dd></div>
          ))}
        </dl>
      </div>
      <ContactForm />
    </div>
  );
}
