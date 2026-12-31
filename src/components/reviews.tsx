import { Star } from "lucide-react";
import { formatDate } from "@/lib/format";
import type { Review, ReviewKind } from "@/lib/schemas";

const kindText: Record<ReviewKind, string> = {
  verified: "Verified purchase",
  customer: "Customer account, purchase not matched",
  shared: "Shared with DENOVA directly",
  sample: "Sample text, not a real review",
};

export function Stars({ rating, size = 17 }: { rating: number; size?: number }) {
  return (
    <span className="inline-flex gap-0.5" role="img" aria-label={`${rating} out of 5`}>
      {[1, 2, 3, 4, 5].map((n) => <Star key={n} size={size} strokeWidth={1.3} fill={n <= Math.round(rating) ? "currentColor" : "none"} />)}
    </span>
  );
}

export function ReviewList({ reviews, showProduct = false }: { reviews: Review[]; showProduct?: boolean }) {
  return (
    <ul className="grid gap-x-12 gap-y-12 md:grid-cols-2 lg:grid-cols-3">
      {reviews.map((r) => (
        <li key={r.id} className="border-t border-current/40 pt-6">
          <Stars rating={r.rating} />
          <blockquote className="mt-4 whitespace-pre-line text-lg">{r.text}</blockquote>
          <p className="mt-5 font-medium">{r.name}{showProduct && <span className="font-normal">, on {r.productName}</span>}</p>
          <p className={r.kind === "sample" ? "mt-1 inline-block bg-ink px-2 text-ivory" : "mt-1 text-[0.95rem] opacity-75"}>{kindText[r.kind]}{r.kind !== "sample" && `, ${formatDate(r.createdAt)}`}</p>
        </li>
      ))}
    </ul>
  );
}
