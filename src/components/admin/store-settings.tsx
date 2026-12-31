"use client";
import Image from "next/image";
import { useState } from "react";
import { policies, type PolicyKey } from "@/data/policies";
import { api, messageOf, RequestError } from "@/lib/api";
import { fieldErrors, homepageSchema, settingsSchema, type Homepage, type Product, type Settings } from "@/lib/schemas";
import { Field, Notice } from "../form";
import { Loading } from "./loading";
import { UploadButton } from "./upload";
import { useLoad } from "./use-load";

type Change = React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>;

export function StoreSettings() {
  const store = useLoad<{ settings: Settings; homepage: Homepage }>("/api/admin/store");
  const products = useLoad<{ products: Product[] }>("/api/admin/products");
  if (!store.data || !products.data) return <Loading error={store.error || products.error} retry={() => { void store.reload(); void products.reload(); }} />;
  return <Form initial={store.data} products={products.data.products} />;
}

function Form({ initial, products }: { initial: { settings: Settings; homepage: Homepage }; products: Product[] }) {
  const [s, setS] = useState(initial.settings);
  const [h, setH] = useState(initial.homepage);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const text = (key: "phone" | "whatsapp" | "email" | "address" | "instagram" | "tiktok" | "facebook" | "deliveryNote", label: string, extra: object = {}) => (
    <Field label={label} value={s[key]} error={errors[key]} onChange={(e: Change) => setS({ ...s, [key]: e.target.value })} {...extra} />
  );
  const chosen = h.featuredIds.flatMap((id) => products.find((p) => p.id === id) ?? []);
  const rest = products.filter((p) => !h.featuredIds.includes(p.id));
  const reorder = (i: number, to: number) => { const next = chosen.map((p) => p.id); next.splice(to, 0, ...next.splice(i, 1)); setH({ ...h, featuredIds: next }); };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const a = settingsSchema.safeParse(s);
    const b = homepageSchema.safeParse(h);
    setNotice(null);
    if (!a.success || !b.success) {
      setErrors({ ...(a.success ? {} : fieldErrors(a.error)), ...(b.success ? {} : fieldErrors(b.error)) });
      return setNotice({ tone: "error", text: "Check the highlighted fields." });
    }
    setErrors({});
    setBusy(true);
    try {
      await api("/api/admin/store", "PUT", { settings: a.data, homepage: b.data });
      setNotice({ tone: "ok", text: "Saved. The shop shows the change on the next page load." });
    } catch (error) {
      if (error instanceof RequestError) setErrors(error.fields);
      setNotice({ tone: "error", text: messageOf(error) });
    }
    setBusy(false);
  }
  const group = "space-y-5 border-t border-ink/25 pt-7";
  const media = (key: "heroPoster" | "heroPosterMobile", label: string) => (
    <div><p className="mb-2 font-medium">{label}</p><span className="relative mb-3 block h-36 w-full bg-black"><Image src={h[key]} alt="" fill sizes="400px" className="object-contain" /></span><UploadButton kind="image" folder="homepage" label="Replace image" onDone={(url) => setH((n) => ({ ...n, [key]: url }))} /></div>
  );
  const film = (key: "heroVideo" | "heroVideoMobile", label: string) => (
    <div><p className="mb-2 font-medium">{label}</p>{h[key] ? <video key={h[key]} src={h[key]} controls muted playsInline preload="metadata" className="mb-3 h-36 w-full bg-black" /> : <p className="mb-3">No film. The image is shown instead.</p>}
      <UploadButton kind="video" folder="homepage" label={h[key] ? "Replace film" : "Upload film"} onDone={(url) => setH((n) => ({ ...n, [key]: url }))} />{h[key] && <button type="button" className="link min-h-11" onClick={() => setH({ ...h, [key]: null })}>Remove film</button>}</div>
  );

  return (
    <form noValidate onSubmit={save} className="max-w-4xl space-y-10 pb-28">
      <h1 className="display-md">Homepage and settings</h1>
      <section className={group}>
        <h2 className="text-2xl">Homepage opening</h2>
        <Field label="Headline" value={h.heroHeadline} error={errors.heroHeadline} onChange={(e: Change) => setH({ ...h, heroHeadline: e.target.value })} />
        <Field label="Supporting line" value={h.heroText} error={errors.heroText} onChange={(e: Change) => setH({ ...h, heroText: e.target.value })} />
        <div className="grid gap-8 sm:grid-cols-2">{film("heroVideo", "Film, wide screens")}{film("heroVideoMobile", "Film, phones")}{media("heroPoster", "Image, wide screens")}{media("heroPosterMobile", "Image, phones")}</div>
      </section>
      <section className={group}>
        <h2 className="text-2xl">Featured perfumes</h2>
        <p>{chosen.length ? "Shown on the homepage in this order." : "No set order, so the homepage shows every perfume marked “Feature on the homepage”."}</p>
        <ol className="divide-y divide-ink/20 bg-white">
          {chosen.map((p, i) => <li key={p.id} className="flex flex-wrap items-center gap-x-6 px-4 py-1"><span className="flex-1">{p.name}</span>{i > 0 && <button type="button" className="link min-h-11" onClick={() => reorder(i, i - 1)}>Move up</button>}<button type="button" className="link min-h-11" onClick={() => setH({ ...h, featuredIds: h.featuredIds.filter((x) => x !== p.id) })}>Remove</button></li>)}
        </ol>
        <div className="flex flex-wrap gap-3">{rest.map((p) => <button type="button" key={p.id} className="btn btn-line-ink" onClick={() => setH({ ...h, featuredIds: [...chosen.map((x) => x.id), p.id] })}>Add {p.name}</button>)}</div>
      </section>
      <section className={group}>
        <h2 className="text-2xl">Delivery</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Delivery charge (PKR)" type="number" min={0} value={s.deliveryFee} error={errors.deliveryFee} hint="Enter 0 for free delivery on every order." onChange={(e: Change) => setS({ ...s, deliveryFee: Number(e.target.value) })} />
          <Field label="Free delivery from (PKR)" optional type="number" min={1} value={s.freeDeliveryOver ?? ""} error={errors.freeDeliveryOver} onChange={(e: Change) => setS({ ...s, freeDeliveryOver: e.target.value ? Number(e.target.value) : null })} />
        </div>
        {text("deliveryNote", "Delivery note at checkout")}
      </section>
      <section className={group}>
        <h2 className="text-2xl">Contact and social</h2>
        <div className="grid gap-5 sm:grid-cols-2">{text("email", "Email address", { type: "email" })}{text("phone", "Phone", { type: "tel" })}{text("whatsapp", "WhatsApp number", { type: "tel" })}{text("address", "Address")}{text("instagram", "Instagram link", { type: "url", placeholder: "https://instagram.com/…" })}{text("tiktok", "TikTok link", { type: "url" })}{text("facebook", "Facebook link", { type: "url" })}</div>
      </section>
      <section className={group}>
        <h2 className="text-2xl">Policies</h2>
        <p>The shop shows a draft until you write your own. Put a heading in CAPITALS on its own line, and leave an empty line between sections.</p>
        {(Object.keys(policies) as PolicyKey[]).map((k) => (
          <div key={k}>
            <Field as="textarea" rows={8} label={policies[k].title} value={s.policies[k]} error={errors[`policies.${k}`]} onChange={(e: Change) => setS({ ...s, policies: { ...s.policies, [k]: e.target.value } })} />
            {!s.policies[k] && <button type="button" className="link min-h-11" onClick={() => setS({ ...s, policies: { ...s.policies, [k]: policies[k].body } })}>Start from the draft</button>}
          </div>
        ))}
      </section>
      <div className="fixed inset-x-0 bottom-0 z-20 flex flex-wrap items-center gap-4 border-t border-ink/25 bg-ivory px-5 py-4 lg:left-[17rem] lg:px-10 xl:px-14">
        <button className="btn btn-ink" disabled={busy}>{busy ? "Saving" : "Save settings"}</button>
        {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      </div>
    </form>
  );
}
