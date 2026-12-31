"use client";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { api, messageOf, RequestError } from "@/lib/api";
import { slugify } from "@/lib/format";
import { projectionWords, sillageWords } from "@/lib/product-text";
import { fieldErrors, MOODS, OCCASIONS, PRICE_RANGE, productInputSchema, SEASONS, type Product, type ProductInput } from "@/lib/schemas";
import { Field, Notice } from "../form";
import { Loading } from "./loading";
import { UploadButton } from "./upload";
import { useLoad } from "./use-load";

const blank: ProductInput = {
  name: "", slug: "", tagline: "", description: "", price: 2950, concentration: "Extrait de Parfum", sizeMl: 50, family: "",
  notes: { top: [], heart: [], base: [] },
  performance: { longevityMinHours: null, longevityMaxHours: null, projection: null, sillage: null },
  occasions: [], seasons: [], moods: [], images: [], cutout: null, videos: [],
  theme: { glow: "#8A672C", deep: "#17110A" }, stock: 0, featured: false, active: false, sort: 100,
};

export function ProductEditor({ id }: { id: string | null }) {
  const { data, error, reload } = useLoad<{ products: Product[] }>("/api/admin/products");
  if (!data) return <Loading error={error} retry={reload} />;
  const product = id ? data.products.find((p) => p.id === id) : null;
  if (id && !product) return <Notice tone="error">This perfume no longer exists. <Link className="link" href="/admin/products">See all perfumes</Link></Notice>;
  return <Editor key={id ?? "new"} id={id} initial={product ?? blank} />;
}

const num = (v: string) => (v.trim() === "" ? null : Number(v));

function Editor({ id, initial }: { id: string | null; initial: ProductInput }) {
  const router = useRouter();
  const [p, setP] = useState<ProductInput>(initial);
  // Notes stay as typed until saving, so commas and spaces can be entered normally.
  const [notes, setNotes] = useState({ top: initial.notes.top.join(", "), heart: initial.notes.heart.join(", "), base: initial.notes.base.join(", ") });
  const [stockSeen, setStockSeen] = useState(initial.stock);
  const [slugEdited, setSlugEdited] = useState(Boolean(id));
  const [priceConfirmed, setPriceConfirmed] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [removing, setRemoving] = useState(false);

  const set = <K extends keyof ProductInput>(key: K, value: ProductInput[K]) => setP((now) => ({ ...now, [key]: value }));
  const outside = p.price < PRICE_RANGE.min || p.price > PRICE_RANGE.max;
  const folder = `products/${p.slug || "new"}`;
  const move = <T,>(list: T[], from: number, to: number) => {
    const next = [...list];
    next.splice(to, 0, ...next.splice(from, 1));
    return next;
  };

  async function save(e: React.FormEvent) {
    e.preventDefault();
    const split = (s: string) => s.split(",").map((n) => n.trim()).filter(Boolean);
    const parsed = productInputSchema.safeParse({ ...p, notes: { top: split(notes.top), heart: split(notes.heart), base: split(notes.base) } });
    setNotice(null);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return setNotice({ tone: "error", text: "Check the highlighted fields." });
    }
    setErrors({});
    setBusy(true);
    try {
      const reply = await api<{ id: string }>(id ? `/api/admin/products/${encodeURIComponent(id)}` : "/api/admin/products", id ? "PUT" : "POST", {
        product: parsed.data, priceConfirmed, ...(id ? { stockSeen } : {}),
      });
      if (!id) return router.replace(`/admin/products/${encodeURIComponent(reply.id)}`);
      // Read back the real stock: an order may have come in while this form was open.
      const fresh = (await api<{ products: Product[] }>("/api/admin/products")).products.find((x) => x.id === id);
      if (fresh) {
        set("stock", fresh.stock);
        setStockSeen(fresh.stock);
      }
      setNotice({ tone: "ok", text: "Perfume saved. The shop shows the change on the next page load." });
    } catch (error) {
      if (error instanceof RequestError) setErrors(error.fields);
      setNotice({ tone: "error", text: messageOf(error) });
    } finally {
      setBusy(false);
    }
  }

  const group = "space-y-5 border-t border-ink/25 pt-7";
  const h2 = "text-2xl";
  const choices = <T extends string>(key: "occasions" | "seasons" | "moods", options: readonly T[], title: string, hint: string) => (
    <fieldset>
      <legend className="font-medium">{title}</legend><p className="mb-2 text-[0.95rem] text-ink/75">{hint}</p>
      <div className="flex flex-wrap gap-x-6">
        {options.map((o) => (
          <label key={o} className="flex min-h-11 items-center gap-2 capitalize"><input type="checkbox" className="size-4 accent-ink" checked={(p[key] as string[]).includes(o)} onChange={(e) => setP((now) => ({ ...now, [key]: e.target.checked ? [...now[key], o] : (now[key] as string[]).filter((x) => x !== o) }))} />{o}</label>
        ))}
      </div>
    </fieldset>
  );
  const level = (key: "projection" | "sillage", label: string, words: string[]) => (
    <Field as="select" label={label} value={p.performance[key] ?? ""} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => set("performance", { ...p.performance, [key]: num(e.target.value) })}>
      <option value="">Not published</option>{words.map((w, i) => <option key={w} value={i + 1}>{i + 1}. {w}</option>)}
    </Field>
  );

  return (
    <form noValidate onSubmit={save} className="max-w-4xl space-y-10 pb-28">
      <div><Link href="/admin/products" className="link">All perfumes</Link><h1 className="display-md mt-3">{id ? initial.name : "Add a perfume"}</h1></div>

      <section className={group}>
        <h2 className={h2}>Basics</h2>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Name" value={p.name} error={errors.name} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setP((now) => ({ ...now, name: e.target.value, slug: slugEdited ? now.slug : slugify(e.target.value) }))} />
          <Field label="Page address" value={p.slug} error={errors.slug} hint={`/perfume/${p.slug || "…"}`} onChange={(e: React.ChangeEvent<HTMLInputElement>) => { setSlugEdited(true); set("slug", e.target.value); }} />
        </div>
        <Field label="Tagline" value={p.tagline} error={errors.tagline} onChange={(e: React.ChangeEvent<HTMLInputElement>) => set("tagline", e.target.value)} />
        <Field as="textarea" rows={5} label="Description" value={p.description} error={errors.description} onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => set("description", e.target.value)} />
        <div className="grid gap-5 sm:grid-cols-3">
          <Field label="Concentration" value={p.concentration} error={errors.concentration} onChange={(e: React.ChangeEvent<HTMLInputElement>) => set("concentration", e.target.value)} />
          <Field label="Bottle size (ml)" type="number" min={1} value={p.sizeMl || ""} error={errors.sizeMl} onChange={(e: React.ChangeEvent<HTMLInputElement>) => set("sizeMl", Number(e.target.value))} />
          <Field label="Fragrance family" optional value={p.family} error={errors.family} placeholder="Woody, floral, amber…" onChange={(e: React.ChangeEvent<HTMLInputElement>) => set("family", e.target.value)} />
        </div>
      </section>

      <section className={group}>
        <h2 className={h2}>Price and stock</h2>
        <div className="grid gap-5 sm:grid-cols-3">
          <div>
            <Field label="Price (PKR)" type="number" min={1} step={1} value={p.price || ""} error={errors.price} hint={`Usual range ${PRICE_RANGE.min} to ${PRICE_RANGE.max}.`} onChange={(e: React.ChangeEvent<HTMLInputElement>) => { set("price", Number(e.target.value)); setPriceConfirmed(false); }} />
            {outside && p.price > 0 && <label className="mt-2 flex min-h-11 items-center gap-2"><input type="checkbox" className="size-4 accent-ink" checked={priceConfirmed} onChange={(e) => setPriceConfirmed(e.target.checked)} />Use this price anyway</label>}
          </div>
          <Field label="Bottles in stock" type="number" min={0} step={1} value={p.stock} error={errors.stock} onChange={(e: React.ChangeEvent<HTMLInputElement>) => set("stock", Number(e.target.value))} />
          <Field label="Position in lists" type="number" min={0} value={p.sort} error={errors.sort} hint="Lowest first." onChange={(e: React.ChangeEvent<HTMLInputElement>) => set("sort", Number(e.target.value))} />
        </div>
        <div className="flex flex-wrap gap-x-8">
          <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-4 accent-ink" checked={p.active} onChange={(e) => set("active", e.target.checked)} />Show in the shop</label>
          <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="size-4 accent-ink" checked={p.featured} onChange={(e) => set("featured", e.target.checked)} />Feature on the homepage</label>
        </div>
      </section>

      <section className={group}>
        <h2 className={h2}>Fragrance notes</h2>
        <p>Separate notes with commas. Only list what is really in the perfume.</p>
        {(["top", "heart", "base"] as const).map((k) => <Field key={k} label={`${k[0].toUpperCase()}${k.slice(1)} notes`} value={notes[k]} error={Object.entries(errors).find(([e]) => e.startsWith(`notes.${k}`))?.[1]} onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNotes((n) => ({ ...n, [k]: e.target.value }))} />)}
      </section>

      <section className={group}>
        <h2 className={h2}>How it wears</h2>
        <p>Use your own testing. The shop always labels these as estimates, and says “Not published yet” for anything left empty.</p>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Longevity, shortest (hours)" type="number" min={0} max={48} step={0.5} value={p.performance.longevityMinHours ?? ""} error={errors["performance.longevityMinHours"]} onChange={(e: React.ChangeEvent<HTMLInputElement>) => set("performance", { ...p.performance, longevityMinHours: num(e.target.value) })} />
          <Field label="Longevity, longest (hours)" type="number" min={0} max={48} step={0.5} value={p.performance.longevityMaxHours ?? ""} error={errors["performance.longevityMaxHours"]} onChange={(e: React.ChangeEvent<HTMLInputElement>) => set("performance", { ...p.performance, longevityMaxHours: num(e.target.value) })} />
          {level("projection", "Projection", projectionWords)}{level("sillage", "Sillage", sillageWords)}
        </div>
        {choices("occasions", OCCASIONS, "Best occasions", "Shown on the perfume page.")}
        {choices("seasons", SEASONS, "Best seasons", "Shown on the perfume page.")}
        {choices("moods", MOODS, "Moods", "Used by the scent finder, the collection filter and “Close in mood”.")}
      </section>

      <section className={group}>
        <h2 className={h2}>Photos</h2>
        <p>The first photo is the main one. Use portrait photos, 1200 × 1500 pixels or larger.</p>
        <ul className="space-y-4">
          {p.images.map((img, i) => (
            <li key={`${img.url}-${i}`} className="grid grid-cols-[5rem_1fr] gap-4 bg-white p-3">
              <span className="relative block h-24"><Image src={img.url} alt="" fill sizes="80px" className="object-cover" /></span>
              <div>
                <Field label={`Describe photo ${i + 1} for people who can’t see it`} value={img.alt} onChange={(e: React.ChangeEvent<HTMLInputElement>) => set("images", p.images.map((x, k) => (k === i ? { ...x, alt: e.target.value } : x)))} />
                <div className="flex gap-6">
                  {i > 0 && <button type="button" className="link min-h-11" onClick={() => set("images", move(p.images, i, i - 1))}>Move up</button>}
                  <button type="button" className="link min-h-11" onClick={() => set("images", p.images.filter((_, k) => k !== i))}>Remove</button>
                </div>
              </div>
            </li>
          ))}
        </ul>
        {errors.images && <p className="text-wine">{errors.images}</p>}
        <UploadButton kind="image" folder={folder} label="Upload a photo" onDone={(url) => setP((now) => ({ ...now, images: [...now.images, { url, alt: `${now.name} bottle` }] }))} />
        <div className="grid gap-5 pt-4 sm:grid-cols-2">
          <div>
            <h3 className="text-xl">Cut-out bottle</h3><p className="mb-3">A PNG or WebP with a transparent background, for the homepage panels. Without one, the main photo is used.</p>
            {p.cutout && <div className="mb-3 flex items-center gap-5"><span className="relative block h-28 w-24" style={{ background: p.theme.deep }}><Image src={p.cutout} alt="" fill sizes="96px" className="object-contain p-2" /></span><button type="button" className="link min-h-11" onClick={() => set("cutout", null)}>Remove</button></div>}
            <UploadButton kind="image" folder={folder} label={p.cutout ? "Replace cut-out" : "Upload cut-out"} onDone={(url) => set("cutout", url)} />
          </div>
          <div>
            <h3 className="text-xl">Colours</h3><p className="mb-3">Taken from the label. Keep both dark enough for ivory text.</p>
            <div className="flex gap-6">{(["glow", "deep"] as const).map((k) => <label key={k} className="block">{k === "glow" ? "Light" : "Background"}<input type="color" value={p.theme[k]} onChange={(e) => set("theme", { ...p.theme, [k]: e.target.value })} className="mt-1 block h-12 w-20 border border-ink/50 bg-white p-1" /></label>)}</div>
          </div>
        </div>
      </section>

      <section className={group}>
        <h2 className={h2}>Films</h2>
        <p>Short, silent loops work best: 6 to 10 seconds, under 5 MB. The first is used full screen on the perfume page.</p>
        <ul className="space-y-4">
          {p.videos.map((v, i) => (
            <li key={`${v.url}-${i}`} className="flex flex-wrap items-start gap-5 bg-white p-3">
              <video src={v.url} poster={v.poster ?? undefined} controls muted playsInline preload="none" className="h-40 bg-black" />
              <div className="space-y-2">
                <UploadButton kind="image" folder={folder} label={v.poster ? "Replace still image" : "Add a still image"} onDone={(url) => setP((now) => ({ ...now, videos: now.videos.map((x, k) => (k === i ? { ...x, poster: url } : x)) }))} />
                <button type="button" className="link min-h-11" onClick={() => set("videos", p.videos.filter((_, k) => k !== i))}>Remove film</button>
              </div>
            </li>
          ))}
        </ul>
        {p.videos.length < 4 && <UploadButton kind="video" folder={folder} label="Upload a film" onDone={(url) => setP((now) => ({ ...now, videos: [...now.videos, { url, poster: null }] }))} />}
      </section>

      {id && (
        <section className={group}>
          <h2 className={h2}>Delete</h2>
          <p>To stop selling it but keep it here, turn off “Show in the shop” instead. Past orders are not affected either way.</p>
          {removing ? (
            <div className="flex flex-wrap items-center gap-4"><span>Delete {initial.name} for good?</span>
              <button type="button" className="btn btn-ink" disabled={busy} onClick={async () => { setBusy(true); try { await api(`/api/admin/products/${encodeURIComponent(id)}`, "DELETE"); router.replace("/admin/products"); } catch (e) { setNotice({ tone: "error", text: messageOf(e) }); setBusy(false); } }}>Delete perfume</button>
              <button type="button" className="link min-h-11" onClick={() => setRemoving(false)}>Keep it</button></div>
          ) : <button type="button" className="btn btn-line-ink" onClick={() => setRemoving(true)}>Delete perfume</button>}
        </section>
      )}

      <div className="fixed inset-x-0 bottom-0 z-20 flex flex-wrap items-center gap-4 border-t border-ink/25 bg-ivory px-5 py-4 lg:left-[17rem] lg:px-10 xl:px-14">
        <button className="btn btn-ink" disabled={busy}>{busy ? "Saving" : "Save perfume"}</button>
        {id && p.active && <Link href={`/perfume/${initial.slug}`} className="link" target="_blank">See it in the shop</Link>}
        {notice && <Notice tone={notice.tone}>{notice.text}</Notice>}
      </div>
    </form>
  );
}
