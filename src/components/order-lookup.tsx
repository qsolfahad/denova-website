"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { api, messageOf, RequestError } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { recallOrder, rememberOrder } from "@/lib/order-memory";
import { fieldErrors, orderLookupSchema, type Order } from "@/lib/schemas";
import { Field, Notice } from "./form";
import { OrderDetails, OrderProgress } from "./order-view";
import { useAuth, useShop } from "./providers";

const lookup = (number: string, email: string) => api<{ order: Order }>("/api/orders/lookup", "POST", { number, email });

/** Confirmation page. Opens straight away for whoever just ordered or is signed in; others confirm their email. */
export function OrderPage({ number }: { number: string }) {
  const { status } = useAuth();
  const { settings } = useShop();
  const [order, setOrder] = useState<Order | null>(null);
  const [justPlaced, setJustPlaced] = useState(false);
  const [state, setState] = useState<"loading" | "ask" | "error">("loading");
  const [problem, setProblem] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (status === "loading") return;
    const email = recallOrder(number);
    let current = true;
    (async () => {
      if (!email && status === "out") return setState("ask");
      setState("loading");
      try {
        const reply = await lookup(number, email ?? "");
        if (!current) return;
        setOrder(reply.order);
        setJustPlaced(Boolean(email) && reply.order.status === "pending");
      } catch (error) {
        if (!current) return;
        const notFound = error instanceof RequestError && [400, 404].includes(error.status);
        setProblem(messageOf(error));
        setState(notFound ? "ask" : "error");
      }
    })();
    return () => {
      current = false;
    };
  }, [number, status, attempt]);

  if (!order)
    return (
      <div className="wrap min-h-[85svh] pb-24 pt-32 md:pt-40">
        {state === "loading" && <p role="status" className="text-lg">Opening your order…</p>}
        {state === "ask" && <><h1 className="display-lg">See your order</h1><p className="mb-8 mt-4 max-w-lg">To protect your details, enter the email address you ordered with.</p><LookupForm fixedNumber={number} onFound={setOrder} /></>}
        {state === "error" && <div className="max-w-xl space-y-5"><h1 className="display-lg">We couldn’t open your order</h1><Notice tone="error">{problem}</Notice><p>If you just placed it, it is saved. Your order number is <strong>{number}</strong>.</p><button className="btn btn-ink" onClick={() => setAttempt((n) => n + 1)}>Try again</button></div>}
      </div>
    );

  return (
    <div className="wrap pb-24 pt-32 md:pt-40">
      <h1 className="display-lg max-w-[18ch]">{justPlaced ? `Thank you, ${order.customer.fullName.split(" ")[0]}. Your order is in.` : "Your order"}</h1>
      <p className="mt-6 text-lg">Order number <strong className="select-all whitespace-nowrap bg-champagne px-2 py-0.5 font-medium">{order.number}</strong>, placed on {formatDate(order.createdAt)}</p>
      {justPlaced && (
        <div className="mt-8 max-w-2xl bg-white p-6">
          <h2 className="text-xl">What happens next</h2>
          <p className="mt-2">Write down your order number. We will confirm the order, pack it and send it to your address.{order.paymentMethod === "cod" && " Have the total ready in cash for the rider."} You can check its progress at any time on the <Link href="/track" className="link">tracking page</Link>{settings.phone || settings.email ? <>, or <Link href="/contact" className="link">contact us</Link> with a question</> : ""}.</p>
        </div>
      )}
      <div className="my-14"><OrderProgress order={order} /></div>
      <OrderDetails order={order} />
      <Link href="/collection" className="btn btn-line-ink mt-14">Continue shopping</Link>
    </div>
  );
}

export function LookupForm({ fixedNumber, onFound }: { fixedNumber?: string; onFound: (order: Order) => void }) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <form
      noValidate
      className="max-w-md space-y-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const email = String(data.get("email") ?? "");
        const parsed = orderLookupSchema.safeParse({ number: fixedNumber ?? data.get("number"), email });
        const found = parsed.success ? {} : fieldErrors(parsed.error);
        if (!email.trim()) found.email = "Enter the email address you ordered with";
        setErrors(found);
        setProblem("");
        if (!parsed.success || Object.keys(found).length) return;
        setBusy(true);
        try {
          const { order } = await lookup(parsed.data.number, email);
          rememberOrder(order.number, order.customer.email);
          onFound(order);
        } catch (error) {
          setProblem(messageOf(error));
        } finally {
          setBusy(false);
        }
      }}
    >
      {!fixedNumber && <Field label="Order number" name="number" placeholder="DN-7K2M9QXA" autoCapitalize="characters" autoComplete="off" error={errors.number} />}
      <Field label="Email address" name="email" type="email" autoComplete="email" error={errors.email} />
      {problem && <Notice tone="error">{problem}</Notice>}
      <button className="btn btn-ink" disabled={busy}>{busy ? "Looking" : "Find my order"}</button>
    </form>
  );
}

export function TrackOrder() {
  const [order, setOrder] = useState<Order | null>(null);
  return (
    <div className="wrap min-h-[85svh] pb-24 pt-32 md:pt-40">
      <h1 className="display-lg">Track an order</h1>
      {order ? (
        <>
          <p className="mb-10 mt-6 text-lg">Order <strong className="font-medium">{order.number}</strong>, placed on {formatDate(order.createdAt)}</p>
          <OrderProgress order={order} />
          <div className="mt-14"><OrderDetails order={order} /></div>
          <button className="btn btn-line-ink mt-12" onClick={() => setOrder(null)}>Track another order</button>
        </>
      ) : (
        <><p className="mb-8 mt-5 max-w-lg text-lg">Your order number is on the confirmation page. It starts with DN.</p><LookupForm onFound={setOrder} /></>
      )}
    </div>
  );
}
