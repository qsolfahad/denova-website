"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { api, messageOf, RequestError } from "@/lib/api";
import { getClientAuth } from "@/lib/firebase-client";
import { formatDate, formatPkr } from "@/lib/format";
import { fieldErrors, profileSchema, PROVINCES, type Order, type Profile } from "@/lib/schemas";
import { statusText } from "@/lib/status-text";
import { AuthForm } from "./auth-form";
import { Field, Notice } from "./form";
import { OrderDetails, OrderProgress } from "./order-view";
import { useAuth } from "./providers";

/** Only paths on this site are allowed after sign-in, never another address. */
const safeNext = (value: string | null) => (value && /^\/(?![/\\])/.test(value) ? value : null);

export function Account() {
  const { status, user, isAdmin, refresh } = useAuth();
  const next = safeNext(useSearchParams().get("next"));
  const router = useRouter();
  useEffect(() => {
    if (status === "in" && next) router.replace(next);
  }, [status, next, router]);

  if (status === "loading" || (status === "in" && next)) return <p role="status" className="wrap min-h-[85svh] pt-40">Opening your account…</p>;
  if (!user)
    return (
      <div className="wrap grid min-h-[85svh] gap-14 pb-24 pt-32 md:pt-40 lg:grid-cols-2">
        <AuthForm />
        <div className="max-w-sm lg:pt-3">
          <h2 className="text-2xl">You don’t need an account to order</h2>
          <p className="mt-3">An account keeps your addresses and order history in one place. For a single order, check out as a guest and <Link href="/track" className="link">track it with your order number</Link>.</p>
        </div>
      </div>
    );
  return <Dashboard key={user.uid} name={user.displayName} email={user.email} verified={user.emailVerified} isAdmin={isAdmin} refresh={refresh} />;
}

const tabs = ["Orders", "Profile", "Addresses"] as const;

function Dashboard({ name, email, verified, isAdmin, refresh }: { name: string | null; email: string | null; verified: boolean; isAdmin: boolean; refresh: () => Promise<void> }) {
  const [data, setData] = useState<{ profile: Profile; orders: Order[] } | null>(null);
  const [problem, setProblem] = useState("");
  const [tab, setTab] = useState<(typeof tabs)[number]>("Orders");
  const [mail, setMail] = useState("");

  const load = useCallback(async () => {
    try {
      setData(await api("/api/account"));
      setProblem("");
    } catch (error) {
      setProblem(messageOf(error));
    }
  }, []);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the network reply
    void load();
  }, [load]);

  const save = async (profile: Profile) => {
    const reply = await api<{ profile: Profile }>("/api/account", "PUT", profile);
    setData((d) => d && { ...d, profile: reply.profile });
  };

  return (
    <div className="wrap min-h-[85svh] pb-24 pt-32 md:pt-40">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <h1 className="display-lg">Hello{(data?.profile.fullName || name) && `, ${(data?.profile.fullName || name)!.split(" ")[0]}`}</h1>
        <div className="flex gap-6">
          {isAdmin && <Link href="/admin" className="link inline-flex min-h-11 items-center">Admin</Link>}
          <button className="link min-h-11" onClick={async () => { const [auth, { signOut }] = await Promise.all([getClientAuth(), import("firebase/auth")]); await signOut(auth); }}>Sign out</button>
        </div>
      </div>
      {!verified && (
        <div className="mt-7 max-w-2xl"><Notice tone="info">
          Confirm your email address ({email}) to see orders you placed as a guest.{" "}
          {mail ? <span>{mail}</span> : <button className="link" onClick={async () => {
            try {
              const [auth, { sendEmailVerification }] = await Promise.all([getClientAuth(), import("firebase/auth")]);
              await sendEmailVerification(auth.currentUser!);
              setMail("We sent you a link.");
            } catch { setMail("The link couldn’t be sent. Try again in a few minutes."); }
          }}>Email me a link</button>}{" "}
          <button className="link" onClick={() => void refresh().then(load)}>I have confirmed it</button>
        </Notice></div>
      )}
      <div role="tablist" aria-label="Account sections" className="mt-10 flex gap-8 border-b border-ink/30">
        {tabs.map((t) => <button key={t} role="tab" id={`tab-${t}`} aria-selected={tab === t} aria-controls="account-panel" onClick={() => setTab(t)} className="-mb-px min-h-12 border-b-2 border-transparent text-lg aria-selected:border-ink">{t}</button>)}
      </div>
      <div id="account-panel" role="tabpanel" aria-labelledby={`tab-${tab}`} className="pt-10">
        {problem ? <div className="max-w-xl space-y-4"><Notice tone="error">{problem}</Notice><button className="btn btn-ink" onClick={() => void load()}>Try again</button></div>
          : !data ? <p role="status">Loading…</p>
          : tab === "Orders" ? <Orders orders={data.orders} />
          : tab === "Profile" ? <ProfileForm profile={data.profile} email={email} save={save} />
          : <Addresses profile={data.profile} save={save} />}
      </div>
    </div>
  );
}

function Orders({ orders }: { orders: Order[] }) {
  const [open, setOpen] = useState<string | null>(null);
  if (!orders.length) return <div><p className="text-lg">You have not ordered anything yet.</p><Link href="/collection" className="btn btn-ink mt-6">Explore the collection</Link></div>;
  return (
    <ul className="divide-y divide-ink/30 border-y border-ink/30">
      {orders.map((o) => (
        <li key={o.number}>
          <button aria-expanded={open === o.number} onClick={() => setOpen(open === o.number ? null : o.number)} className="grid w-full gap-x-6 gap-y-1 py-5 text-left sm:grid-cols-[9rem_1fr_9rem_8rem]">
            <span className="font-medium">{o.number}</span><span>{o.items.map((i) => `${i.quantity} × ${i.name}`).join(", ")}<span className="block text-[0.95rem] text-ink/80">{formatDate(o.createdAt)}</span></span><span>{statusText[o.status].label}</span><span className="sm:text-right">{formatPkr(o.total)}</span>
          </button>
          {open === o.number && <div className="space-y-12 pb-12 pt-5"><OrderProgress order={o} /><OrderDetails order={o} /></div>}
        </li>
      ))}
    </ul>
  );
}

function useSave(save: (p: Profile) => Promise<void>) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<{ tone: "ok" | "error"; text: string } | "busy" | null>(null);
  const run = async (draft: unknown, done: string) => {
    const parsed = profileSchema.safeParse(draft);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      setState(null);
      return false;
    }
    setErrors({});
    setState("busy");
    try {
      await save(parsed.data);
      setState({ tone: "ok", text: done });
      return true;
    } catch (error) {
      if (error instanceof RequestError) setErrors(error.fields);
      setState({ tone: "error", text: messageOf(error) });
      return false;
    }
  };
  return { errors, busy: state === "busy", notice: state && state !== "busy" ? <Notice tone={state.tone}>{state.text}</Notice> : null, run };
}

function ProfileForm({ profile, email, save }: { profile: Profile; email: string | null; save: (p: Profile) => Promise<void> }) {
  const { errors, busy, notice, run } = useSave(save);
  return (
    <form noValidate className="max-w-md space-y-5" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); void run({ ...profile, fullName: f.get("fullName"), phone: f.get("phone") }, "Profile saved."); }}>
      <Field label="Full name" name="fullName" autoComplete="name" defaultValue={profile.fullName} error={errors.fullName} />
      <Field label="Phone number" optional name="phone" type="tel" autoComplete="tel" defaultValue={profile.phone} error={errors.phone} />
      <p>You sign in with {email}.</p>
      {notice}
      <button className="btn btn-ink" disabled={busy}>{busy ? "Saving" : "Save profile"}</button>
    </form>
  );
}

function Addresses({ profile, save }: { profile: Profile; save: (p: Profile) => Promise<void> }) {
  const [adding, setAdding] = useState(false);
  const { errors, busy, notice, run } = useSave(save);
  const at = `addresses.${profile.addresses.length}.`;
  return (
    <div className="max-w-2xl">
      {!profile.addresses.length && !adding && <p className="mb-6 text-lg">Save an address and checkout will fill it in for you.</p>}
      <ul className="divide-y divide-ink/30">
        {profile.addresses.map((a, i) => (
          <li key={i} className="flex justify-between gap-6 py-5">
            <address className="not-italic"><strong className="font-medium">{a.label}</strong><br />{a.house}, {a.street}<br />{a.area}, {a.city}, {a.province} {a.postalCode}</address>
            <button className="link min-h-11 self-start" disabled={busy} onClick={() => void run({ ...profile, addresses: profile.addresses.filter((_, k) => k !== i) }, "Address removed.")}>Remove<span className="sr-only"> {a.label}</span></button>
          </li>
        ))}
      </ul>
      {adding ? (
        <form noValidate className="mt-8 grid gap-5 sm:grid-cols-2" onSubmit={async (e) => {
          e.preventDefault();
          if (await run({ ...profile, addresses: [...profile.addresses, Object.fromEntries(new FormData(e.currentTarget))] }, "Address saved.")) setAdding(false);
        }}>
          <Field label="Name this address" name="label" placeholder="Home" error={errors[`${at}label`]} />
          <Field label="House or building number" name="house" error={errors[`${at}house`]} />
          <Field label="Street address" name="street" autoComplete="address-line1" error={errors[`${at}street`]} />
          <Field label="Area" name="area" autoComplete="address-line2" error={errors[`${at}area`]} />
          <Field label="City" name="city" autoComplete="address-level2" error={errors[`${at}city`]} />
          <Field as="select" label="Province" name="province" defaultValue="" error={errors[`${at}province`]}><option value="" disabled>Choose a province</option>{PROVINCES.map((p) => <option key={p}>{p}</option>)}</Field>
          <Field label="Postal code" optional name="postalCode" inputMode="numeric" autoComplete="postal-code" error={errors[`${at}postalCode`]} />
          <div className="flex gap-3 sm:col-span-2"><button className="btn btn-ink" disabled={busy}>{busy ? "Saving" : "Save address"}</button><button type="button" className="btn btn-line-ink" onClick={() => setAdding(false)}>Cancel</button></div>
        </form>
      ) : profile.addresses.length < 5 && <button className="btn btn-ink mt-4" onClick={() => setAdding(true)}>Add an address</button>}
      <div className="mt-6">{notice}</div>
    </div>
  );
}
