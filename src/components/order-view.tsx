import { Check } from "lucide-react";
import Image from "next/image";
import { formatDateTime, formatPkr } from "@/lib/format";
import type { Order, OrderStatus } from "@/lib/schemas";
import { paymentText, statusText } from "@/lib/status-text";

const path: OrderStatus[] = ["pending", "confirmed", "processing", "shipped", "delivered"];

export function OrderProgress({ order }: { order: Order }) {
  const reached = path.indexOf(order.status);
  const at = (s: OrderStatus) => order.statusHistory.findLast((h) => h.status === s)?.at;
  if (order.status === "cancelled")
    return <p className="border-l-2 border-wine pl-4"><strong className="font-medium">Cancelled{at("cancelled") && ` on ${formatDateTime(at("cancelled")!)}`}.</strong> {statusText.cancelled.meaning}</p>;
  return (
    <div>
      <p className="text-lg"><strong className="font-medium">{statusText[order.status].label}.</strong> {statusText[order.status].meaning}</p>
      <ol className="mt-7 grid gap-4 sm:grid-cols-5 sm:gap-0">
        {path.map((s, i) => (
          <li key={s} aria-current={i === reached ? "step" : undefined} className="relative flex gap-3 sm:block sm:pr-3">
            <span className={`relative z-10 grid size-7 shrink-0 place-items-center rounded-full border ${i <= reached ? "border-ink bg-ink text-ivory" : "border-ink/50 bg-ivory"}`}>{i <= reached && <Check size={15} aria-hidden />}</span>
            {i < path.length - 1 && <span aria-hidden className={`absolute max-sm:left-3.5 max-sm:top-7 max-sm:h-full max-sm:w-px sm:left-7 sm:right-0 sm:top-3.5 sm:h-px ${i < reached ? "bg-ink" : "bg-ink/35"}`} />}
            <span className="block sm:mt-3"><span className="block font-medium">{statusText[s].label}</span>{i <= reached && at(s) && <span className="text-[0.95rem] text-ink/80">{formatDateTime(at(s)!)}</span>}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function OrderDetails({ order }: { order: Order }) {
  const s = order.shipping;
  return (
    <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:gap-16">
      <div>
        <h2 className="text-2xl">What you ordered</h2>
        <ul className="mt-3 divide-y divide-ink/20">
          {order.items.map((i) => (
            <li key={i.productId} className="grid grid-cols-[4rem_1fr_auto] gap-4 py-4">
              <span className="relative h-20 bg-white">{i.image && <Image src={i.image} alt="" fill sizes="64px" className="object-contain p-1" />}</span>
              <span><span className="block font-display text-lg font-bold">{i.name}</span>{i.quantity} × {formatPkr(i.unitPrice)}, {i.sizeMl} ml</span>
              <span>{formatPkr(i.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <dl className="grid grid-cols-[1fr_auto] gap-y-2 border-t border-ink/30 pt-4">
          <dt>Subtotal</dt><dd>{formatPkr(order.subtotal)}</dd>
          <dt>Delivery</dt><dd>{order.deliveryFee ? formatPkr(order.deliveryFee) : "Free"}</dd>
          <dt className="text-lg font-medium">Total</dt><dd className="text-lg font-medium">{formatPkr(order.total)}</dd>
        </dl>
      </div>
      <div className="space-y-7">
        <div><h2 className="text-2xl">Delivering to</h2>
          <address className="mt-3 not-italic">{order.customer.fullName}<br />{s.house}, {s.street}<br />{s.area}, {s.city}<br />{s.province} {s.postalCode}</address>
          {s.instructions && <p className="mt-2 whitespace-pre-line">Instructions: {s.instructions}</p>}
        </div>
        <div><h2 className="text-2xl">Contact</h2><p className="mt-3 break-words">{order.customer.phone}{order.customer.whatsapp && <><br />WhatsApp {order.customer.whatsapp}</>}<br />{order.customer.email}</p></div>
        <div><h2 className="text-2xl">Payment</h2><p className="mt-3">{paymentText[order.paymentStatus]}</p></div>
      </div>
    </div>
  );
}
