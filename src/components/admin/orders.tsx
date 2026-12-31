"use client";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { api, messageOf } from "@/lib/api";
import { formatDateTime, formatPkr } from "@/lib/format";
import { ORDER_STATUSES, type Order, type OrderStatus } from "@/lib/schemas";
import { paymentText, statusText } from "@/lib/status-text";
import { Notice } from "../form";
import { OrderDetails, OrderProgress } from "../order-view";
import { Loading } from "./loading";
import { useLoad } from "./use-load";

type Page = { orders: Order[]; more: boolean };

export function OrderList() {
  const [filter, setFilter] = useState<OrderStatus | "">("");
  const started = useRef(false);
  // The overview links straight to one status with ?status=pending.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    const wanted = new URLSearchParams(window.location.search).get("status") as OrderStatus;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the address once, after hydration
    if (ORDER_STATUSES.includes(wanted)) setFilter(wanted);
  }, []);
  return (
    <>
      <h1 className="display-md">Orders</h1>
      <div role="group" aria-label="Filter by status" className="mt-6 flex flex-wrap gap-x-6">
        {(["", ...ORDER_STATUSES] as const).map((s) => <button key={s || "all"} aria-pressed={filter === s} onClick={() => setFilter(s)} className="min-h-11 underline-offset-8 aria-pressed:font-medium aria-pressed:underline">{s ? statusText[s].label : "All"}</button>)}
      </div>
      <OrderTable key={filter} filter={filter} />
    </>
  );
}

function OrderTable({ filter }: { filter: OrderStatus | "" }) {
  const path = `/api/admin/orders${filter ? `?status=${filter}` : ""}`;
  const { data, setData, error, reload } = useLoad<Page>(path);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  if (!data) return <div className="mt-6"><Loading error={error} retry={reload} /></div>;
  if (!data.orders.length) return <p className="mt-6">{filter ? `No ${filter} orders.` : "No orders yet. They will appear here as soon as someone checks out."}</p>;
  return (
    <>
      <div className="mt-4 overflow-x-auto bg-white">
        <table className="w-full min-w-[52rem] text-left">
          <thead className="border-b border-ink/40"><tr>{["Order", "Placed", "Customer", "City", "Total", "Payment", "Status"].map((h) => <th key={h} scope="col" className="p-4 font-medium">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-ink/15">
            {data.orders.map((o) => (
              <tr key={o.number}>
                <th scope="row" className="whitespace-nowrap p-4 font-normal"><Link className="link" href={`/admin/orders/${o.number}`}>{o.number}</Link></th>
                <td className="whitespace-nowrap p-4">{formatDateTime(o.createdAt)}</td><td className="p-4">{o.customer.fullName}</td><td className="p-4">{o.shipping.city}</td><td className="whitespace-nowrap p-4">{formatPkr(o.total)}</td><td className="p-4">{paymentText[o.paymentStatus]}</td><td className="p-4 font-medium">{statusText[o.status].label}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {problem && <div className="mt-4"><Notice tone="error">{problem}</Notice></div>}
      {data.more && (
        <button className="btn btn-line-ink mt-6" disabled={busy} onClick={async () => {
          setBusy(true);
          setProblem("");
          try {
            const next = await api<Page>(`${path}${filter ? "&" : "?"}before=${encodeURIComponent(data.orders.at(-1)!.createdAt)}`);
            setData({ orders: [...data.orders, ...next.orders], more: next.more });
          } catch (e) { setProblem(messageOf(e)); }
          setBusy(false);
        }}>{busy ? "Loading" : "Show older orders"}</button>
      )}
    </>
  );
}

const action: Record<OrderStatus, string> = { pending: "", confirmed: "Confirm order", processing: "Start packing", shipped: "Mark as shipped", delivered: "Mark as delivered", cancelled: "Cancel order" };

export function OrderEditor({ number }: { number: string }) {
  const { data, setData, error, reload } = useLoad<{ order: Order; next: OrderStatus[] }>(`/api/admin/orders/${encodeURIComponent(number)}`);
  const [busy, setBusy] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [problem, setProblem] = useState("");
  if (!data) return <Loading error={error} retry={reload} />;
  const { order, next } = data;
  const change = async (status: OrderStatus) => {
    setBusy(true);
    setProblem("");
    try {
      setData(await api(`/api/admin/orders/${order.number}`, "PATCH", { status }));
      setCancelling(false);
    } catch (e) {
      setProblem(messageOf(e));
      void reload();
    }
    setBusy(false);
  };
  const forward = next.find((s) => s !== "cancelled");
  return (
    <div className="max-w-5xl">
      <Link href="/admin/orders" className="link">All orders</Link>
      <h1 className="display-md mt-3">Order {order.number}</h1>
      <p className="mt-2">Placed {formatDateTime(order.createdAt)}, {order.userId ? "from an account" : "as a guest"}</p>
      <div className="mt-9"><OrderProgress order={order} /></div>
      {next.length > 0 && (
        <div className="mt-9 flex flex-wrap items-center gap-4 border-y border-ink/25 py-5">
          {cancelling ? (
            <><span>Cancel this order and put {order.items.reduce((n, i) => n + i.quantity, 0)} bottle(s) back in stock? This can’t be undone.</span>
              <button className="btn btn-ink" disabled={busy} onClick={() => void change("cancelled")}>Cancel order</button><button className="link min-h-11" onClick={() => setCancelling(false)}>Keep it</button></>
          ) : (
            <>{forward && <button className="btn btn-ink" disabled={busy} onClick={() => void change(forward)}>{busy ? "Saving" : action[forward]}</button>}
              {next.includes("cancelled") && <button className="btn btn-line-ink" disabled={busy} onClick={() => setCancelling(true)}>Cancel order</button>}</>
          )}
        </div>
      )}
      {problem && <div className="mt-5"><Notice tone="error">{problem}</Notice></div>}
      <div className="mt-10"><OrderDetails order={order} /></div>
    </div>
  );
}
