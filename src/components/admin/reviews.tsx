"use client";
import { useState } from "react";
import { api, messageOf } from "@/lib/api";
import { formatDate } from "@/lib/format";
import { adminReviewSchema, fieldErrors, type Product, type Review } from "@/lib/schemas";
import { Field, Notice } from "../form";
import { Stars } from "../reviews";
import { Loading } from "./loading";
import { useLoad } from "./use-load";

const kinds = { verified: "Verified purchase", customer: "Account, purchase not matched", shared: "Added by you", sample: "Sample" };
const states = { pending: "Waiting for you", approved: "Published", hidden: "Hidden" };

export function ReviewManager() {
  const { data, error, reload } = useLoad<{ reviews: Review[] }>("/api/admin/reviews");
  const [problem, setProblem] = useState("");
  const [adding, setAdding] = useState(false);
  const [deleting, setDeleting] = useState("");
  const run = async (work: () => Promise<unknown>) => {
    setProblem("");
    try {
      await work();
      await reload();
    } catch (e) {
      setProblem(messageOf(e));
    }
  };
  const order = { pending: 0, approved: 1, hidden: 2 };
  return (
    <div className="max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-4"><h1 className="display-md">Reviews</h1>{!adding && <button className="btn btn-ink" onClick={() => setAdding(true)}>Add a testimonial</button>}</div>
      <p className="mt-3 max-w-2xl">Publish honest reviews, good or bad. Hide only what is abusive, private or not about the perfume.</p>
      {adding && <AddReview done={() => { setAdding(false); void reload(); }} cancel={() => setAdding(false)} />}
      {problem && <div className="mt-5"><Notice tone="error">{problem}</Notice></div>}
      <div className="mt-8">
        {!data ? <Loading error={error} retry={reload} /> : !data.reviews.length ? <p>No reviews yet.</p> : (
          <ul className="space-y-4">
            {[...data.reviews].sort((a, b) => order[a.status] - order[b.status]).map((r) => (
              <li key={r.id} className="bg-white p-6">
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1"><Stars rating={r.rating} /><strong className="font-medium">{states[r.status]}</strong><span>{kinds[r.kind]}</span><span>{formatDate(r.createdAt)}</span></div>
                <p className="mt-3 whitespace-pre-line text-lg">{r.text}</p><p className="mt-2">{r.name}, on {r.productName}</p>
                <div className="mt-2 flex flex-wrap items-center gap-x-6">
                  {r.status !== "approved" && <button className="link min-h-11" onClick={() => void run(() => api(`/api/admin/reviews/${r.id}`, "PATCH", { status: "approved" }))}>Publish</button>}
                  {r.status !== "hidden" && <button className="link min-h-11" onClick={() => void run(() => api(`/api/admin/reviews/${r.id}`, "PATCH", { status: "hidden" }))}>Hide</button>}
                  {deleting === r.id ? <><span>Delete for good?</span><button className="link min-h-11 text-wine" onClick={() => void run(() => api(`/api/admin/reviews/${r.id}`, "DELETE"))}>Delete review</button><button className="link min-h-11" onClick={() => setDeleting("")}>Keep it</button></> : <button className="link min-h-11" onClick={() => setDeleting(r.id)}>Delete</button>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function AddReview({ done, cancel }: { done: () => void; cancel: () => void }) {
  const products = useLoad<{ products: Product[] }>("/api/admin/products");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState("");
  if (!products.data) return <div className="mt-6"><Loading error={products.error} retry={products.reload} /></div>;
  return (
    <form noValidate className="mt-6 space-y-5 border border-ink/30 p-6" onSubmit={async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.currentTarget));
      const parsed = adminReviewSchema.safeParse({ ...f, rating: Number(f.rating) });
      setProblem("");
      if (!parsed.success) return setErrors(fieldErrors(parsed.error));
      setErrors({});
      try { await api("/api/admin/reviews", "POST", parsed.data); done(); } catch (error) { setProblem(messageOf(error)); }
    }}>
      <p>For words a real customer sent you on WhatsApp or Instagram, with their permission. It is labelled “Shared with DENOVA directly”, never as a verified purchase.</p>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Customer name" name="name" error={errors.name} />
        <Field as="select" label="Perfume" name="productId" error={errors.productId}>{products.data.products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</Field>
        <Field as="select" label="Rating" name="rating" error={errors.rating}>{[5, 4, 3, 2, 1].map((n) => <option key={n}>{n}</option>)}</Field>
        <Field as="select" label="What is it?" name="kind" hint="Sample text carries a visible “not a real review” label."><option value="shared">Real words from a customer</option><option value="sample">Sample text, for layout only</option></Field>
      </div>
      <Field as="textarea" rows={4} label="Their words" name="text" error={errors.text} />
      {problem && <Notice tone="error">{problem}</Notice>}
      <div className="flex gap-3"><button className="btn btn-ink">Publish testimonial</button><button type="button" className="btn btn-line-ink" onClick={cancel}>Cancel</button></div>
    </form>
  );
}
