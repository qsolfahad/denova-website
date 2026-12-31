"use client";
import { Banknote, CreditCard, LoaderCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, messageOf, RequestError } from "@/lib/api";
import { cart, useCartItems } from "@/lib/cart";
import { formatPkr } from "@/lib/format";
import { clearRequestId, rememberOrder, requestIdFor } from "@/lib/order-memory";
import { checkoutSchema, fieldErrors, PROVINCES, type Order, type OrderItem, type PaymentMethod, type Profile } from "@/lib/schemas";
import { Field, Notice } from "./form";
import { useAuth, useBag, useShop } from "./providers";

type Quote = { items: OrderItem[]; issues: { id: string; message: string; available: number }[]; subtotal: number; deliveryFee: number; total: number };

export function Checkout() {
  const { settings, live } = useShop();
  const { user, status } = useAuth();
  const items = useCartItems();
  const bag = useBag();
  const router = useRouter();
  const form = useRef<HTMLFormElement>(null);
  const summary = useRef<HTMLDivElement>(null);
  const sending = useRef(false);
  const typed = useRef(false);

  const [quote, setQuote] = useState<{ key: string; data: Quote } | null>(null);
  const [onlineReady, setOnlineReady] = useState(false);
  const [quoteProblem, setQuoteProblem] = useState("");
  const [method, setMethod] = useState<PaymentMethod>("cod");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState("");
  const [placing, setPlacing] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [addressIndex, setAddressIndex] = useState(0);
  const key = JSON.stringify(items);

  const loadQuote = useCallback(async () => {
    if (!live || key === "[]") return;
    try {
      const reply = await api<{ quote: Quote; onlinePayment: boolean }>("/api/cart/quote", "POST", { items: JSON.parse(key) });
      setQuote({ key, data: reply.quote });
      setOnlineReady(reply.onlinePayment);
      setQuoteProblem("");
    } catch (error) {
      setQuoteProblem(messageOf(error));
    }
  }, [key, live]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the network reply
    void loadQuote();
  }, [loadQuote]);

  useEffect(() => {
    if (status !== "in" || !live) return;
    let current = true;
    api<{ profile: Profile }>("/api/account")
      // Never replace details the customer has already started typing.
      .then((r) => current && !typed.current && setProfile(r.profile))
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [status, live]);

  // The server's quote wins as soon as it is here. Until then show the catalogue's own sums.
  const current = quote?.key === key ? quote.data : null;
  const lines = current
    ? current.items
    : bag.lines.map(({ product: p, quantity }) => ({ productId: p.id, slug: p.slug, name: p.name, image: p.cutout ?? p.images[0]?.url ?? null, sizeMl: p.sizeMl, unitPrice: p.price, quantity, lineTotal: p.price * quantity }));
  const totals = current ?? bag;
  const issues = current?.issues ?? [];

  if (placing === false && !items.length)
    return (
      <div className="wrap flex min-h-[85svh] flex-col items-start justify-center gap-6 pt-24">
        <h1 className="display-lg">Your bag is empty</h1>
        <p>Add a perfume first, then come back here to order it.</p>
        <Link href="/collection" className="btn btn-ink">Explore the collection</Link>
      </div>
    );

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending.current) return;
    const data = new FormData(event.currentTarget);
    const value = (name: string) => String(data.get(name) ?? "");
    const parsed = checkoutSchema.safeParse({
      customer: { fullName: value("customer.fullName"), email: value("customer.email"), phone: value("customer.phone"), whatsapp: value("customer.whatsapp") },
      shipping: Object.fromEntries(["house", "street", "area", "city", "province", "postalCode", "instructions"].map((f) => [f, value(`shipping.${f}`)])),
      paymentMethod: method,
      items,
      expectedTotal: totals.total,
      requestId: requestIdFor(items),
    });
    setProblem("");
    if (!parsed.success) {
      const found = fieldErrors(parsed.error);
      setErrors(found);
      focusFirst(found);
      return;
    }
    setErrors({});
    sending.current = true;
    setPlacing(true);
    try {
      const { order, redirectUrl } = await api<{ order: Order; redirectUrl: string | null }>("/api/orders", "POST", parsed.data);
      rememberOrder(order.number, order.customer.email);
      clearRequestId();
      cart.clear();
      if (redirectUrl) window.location.assign(redirectUrl);
      else router.replace(`/order/${order.number}`);
      // Stays locked while the confirmation page opens.
    } catch (error) {
      sending.current = false;
      setPlacing(false);
      setProblem(messageOf(error));
      if (error instanceof RequestError) {
        if (error.data.quote) {
          setQuote({ key, data: error.data.quote as Quote });
          summary.current?.scrollIntoView({ block: "center" });
        }
        if (Object.keys(error.fields).length) {
          setErrors(error.fields);
          focusFirst(error.fields);
        }
      }
    }
  }
  const focusFirst = (found: Record<string, string>) => {
    const first = [...(form.current?.elements ?? [])].find((el) => (el as HTMLInputElement).name in found) as HTMLElement | undefined;
    first?.focus();
  };

  const saved = profile?.addresses[addressIndex];
  const legend = "mb-5 font-display text-2xl font-bold";
  const heading = "grid gap-5 sm:grid-cols-2";

  return (
    <div className="wrap pb-24 pt-28 md:pt-36">
      <h1 className="display-lg">Checkout</h1>
      {status !== "in" && <p className="mt-4">You can order as a guest. <Link href="/account?next=/checkout" className="link">Sign in</Link> if you want this order saved to an account.</p>}
      {!live && <div className="mt-6 max-w-2xl"><Notice tone="info">Orders are not open yet. The shop has to be connected to its database first, so nothing you enter here will be sent.</Notice></div>}

      <div className="mt-12 grid gap-14 lg:grid-cols-[1.35fr_1fr] lg:gap-20">
        {/* Re-keyed so saved details fill in once the profile arrives or another address is chosen. */}
        <form ref={form} id="checkout" key={`${user?.uid ?? "guest"}-${profile ? "ready" : "blank"}-${addressIndex}`} noValidate onSubmit={submit} onInput={(e) => {
          typed.current = true;
          // A message goes away as soon as its field is being corrected.
          const { name } = e.target as HTMLInputElement;
          setErrors((now) => (name in now ? Object.fromEntries(Object.entries(now).filter(([k]) => k !== name)) : now));
        }} className="space-y-14">
          <fieldset>
            <legend className={legend}>Your details</legend>
            <div className={heading}>
              <Field wrapClass="sm:col-span-2" label="Full name" name="customer.fullName" autoComplete="name" defaultValue={profile?.fullName} error={errors["customer.fullName"]} />
              <Field label="Email address" name="customer.email" type="email" autoComplete="email" defaultValue={user?.email ?? ""} error={errors["customer.email"]} hint="You need it to track your order." />
              <Field label="Phone number" name="customer.phone" type="tel" autoComplete="tel" defaultValue={profile?.phone} placeholder="0300 1234567" error={errors["customer.phone"]} hint="For the delivery rider." />
              <Field label="WhatsApp number" optional name="customer.whatsapp" type="tel" placeholder="0300 1234567" error={errors["customer.whatsapp"]} />
            </div>
          </fieldset>

          <fieldset>
            <legend className={legend}>Where to deliver</legend>
            {profile && profile.addresses.length > 0 && (
              <Field wrapClass="mb-5" as="select" label="Use a saved address" value={addressIndex} onChange={(e: React.ChangeEvent<HTMLSelectElement>) => setAddressIndex(Number(e.target.value))}>
                {profile.addresses.map((a, i) => <option key={i} value={i}>{a.label}: {a.house}, {a.street}, {a.city}</option>)}
                <option value={profile.addresses.length}>A new address</option>
              </Field>
            )}
            <div className={heading}>
              <Field label="House or building number" name="shipping.house" defaultValue={saved?.house} error={errors["shipping.house"]} />
              <Field label="Street address" name="shipping.street" autoComplete="address-line1" defaultValue={saved?.street} error={errors["shipping.street"]} />
              <Field label="Area" name="shipping.area" autoComplete="address-line2" defaultValue={saved?.area} error={errors["shipping.area"]} />
              <Field label="City" name="shipping.city" autoComplete="address-level2" defaultValue={saved?.city} error={errors["shipping.city"]} />
              <Field as="select" label="Province" name="shipping.province" autoComplete="address-level1" defaultValue={saved?.province ?? ""} error={errors["shipping.province"]}>
                <option value="" disabled>Choose a province</option>
                {PROVINCES.map((p) => <option key={p}>{p}</option>)}
              </Field>
              <Field label="Postal code" optional name="shipping.postalCode" inputMode="numeric" autoComplete="postal-code" defaultValue={saved?.postalCode} error={errors["shipping.postalCode"]} />
              <Field wrapClass="sm:col-span-2" as="textarea" rows={3} label="Delivery instructions" optional name="shipping.instructions" error={errors["shipping.instructions"]} />
            </div>
          </fieldset>

          <fieldset>
            <legend className={legend}>How to pay</legend>
            <div className="divide-y divide-ink/25 border border-ink/40 bg-white">
              {([
                ["cod", Banknote, "Cash on delivery", "Pay the rider when your order arrives.", true],
                ["online", CreditCard, "Card or mobile wallet", onlineReady ? "You will continue to a secure payment page." : "Not available yet.", onlineReady],
              ] as const).map(([id, Icon, title, text, enabled]) => (
                <label key={id} className={`flex items-start gap-4 p-5 ${enabled ? "cursor-pointer" : "text-ink/70"}`}>
                  <input type="radio" name="payment" value={id} checked={method === id} disabled={!enabled} onChange={() => setMethod(id)} className="mt-1.5 size-4 accent-ink" />
                  <span className="flex-1"><span className="block font-medium">{title}</span>{text}</span>
                  <Icon strokeWidth={1.3} aria-hidden />
                </label>
              ))}
            </div>
          </fieldset>
        </form>

        <aside aria-labelledby="summary-title">
          <div ref={summary} className="bg-white p-6 md:p-8 lg:sticky lg:top-24">
            <h2 id="summary-title" className="text-2xl">Your order</h2>
            <ul className="mt-5 divide-y divide-ink/20">
              {lines.map((l) => {
                const issue = issues.find((i) => i.id === l.productId);
                return (
                  <li key={l.productId} className="grid grid-cols-[4rem_1fr_auto] gap-4 py-4">
                    <span className="relative h-20 bg-ivory">{l.image && <Image src={l.image} alt="" fill sizes="64px" className="object-contain p-1" />}</span>
                    <span>
                      <span className="block font-display text-lg font-bold leading-tight">{l.name}</span>
                      <span className="text-[0.95rem] text-ink/80">{l.quantity} × {formatPkr(l.unitPrice)}, {l.sizeMl} ml</span>
                      {issue && (
                        <span className="mt-1 block text-[0.95rem] text-wine">{issue.message}.{" "}
                          <button type="button" className="link min-h-8" onClick={() => cart.set(l.productId, Math.min(l.quantity, issue.available), issue.available)}>{issue.available ? `Change to ${issue.available}` : "Remove it"}</button>
                        </span>
                      )}
                    </span>
                    <span>{formatPkr(l.lineTotal)}</span>
                  </li>
                );
              })}
            </ul>
            {[...issues.filter((i) => !lines.some((l) => l.productId === i.id)).map((i) => ({ id: i.id, message: i.message })), ...(current ? [] : bag.missing.map((m) => ({ id: m.id, message: "One perfume in your bag is no longer sold" })))].map((i) => (
              <p key={i.id} className="py-2 text-wine">{i.message}. <button type="button" className="link" onClick={() => cart.remove(i.id)}>Remove it</button></p>
            ))}
            <dl className="mt-2 grid grid-cols-[1fr_auto] gap-y-2 border-t border-ink/30 pt-5" aria-live="polite">
              <dt>Subtotal</dt><dd>{formatPkr(totals.subtotal)}</dd>
              <dt>Delivery</dt><dd>{totals.deliveryFee ? formatPkr(totals.deliveryFee) : "Free"}</dd>
              <dt className="pt-2 text-xl font-medium">Total</dt><dd className="pt-2 text-xl font-medium">{formatPkr(totals.total)}</dd>
            </dl>
            {settings.deliveryNote && <p className="mt-3 text-[0.95rem] text-ink/80">{settings.deliveryNote}</p>}
            <div className="mt-6 space-y-3">
              {problem && <Notice tone="error">{problem}</Notice>}
              {quoteProblem && !problem && <Notice tone="error">{quoteProblem} <button type="button" className="link" onClick={() => void loadQuote()}>Check again</button></Notice>}
              <button form="checkout" className="btn btn-ink w-full" disabled={placing || !live || !current || issues.length > 0}>
                {placing ? <><LoaderCircle className="animate-spin" size={18} aria-hidden /> Placing your order</> : live && !current && !quoteProblem ? "Checking prices and stock" : "Place order"}
              </button>
              <p className="text-[0.95rem] text-ink/80">By ordering you accept our <Link href="/policies/terms" className="link">terms</Link>. See how we use your details in the <Link href="/policies/privacy" className="link">privacy policy</Link>.</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
