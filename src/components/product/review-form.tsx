"use client";
import { Star } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { api, messageOf, RequestError } from "@/lib/api";
import { fieldErrors, reviewInputSchema } from "@/lib/schemas";
import { Field, Notice } from "../form";
import { useAuth } from "../providers";

export function ReviewForm({ productId, productName }: { productId: string; productName: string }) {
  const { status, user } = useAuth();
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [problem, setProblem] = useState("");

  if (state === "sent") return <Notice tone="ok">Thank you. Your review will appear here once we have checked it.</Notice>;
  if (status !== "in") return <p><Link href={`/account?next=${encodeURIComponent(path)}`} className="link">Sign in</Link> to review {productName}.</p>;
  if (!open) return <button className="btn btn-line-ink" onClick={() => setOpen(true)}>Write a review</button>;

  return (
    <form
      noValidate
      className="max-w-xl space-y-5"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        const parsed = reviewInputSchema.safeParse({ productId, rating, name: form.get("name"), text: form.get("text") });
        if (!parsed.success) return setErrors(fieldErrors(parsed.error));
        setErrors({});
        setProblem("");
        setState("sending");
        try {
          await api("/api/reviews", "POST", parsed.data);
          setState("sent");
        } catch (error) {
          setState("idle");
          setProblem(messageOf(error));
          if (error instanceof RequestError) setErrors(error.fields);
        }
      }}
    >
      <fieldset>
        <legend className="mb-1 font-medium">Your rating</legend>
        <div className="flex">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="grid size-11 cursor-pointer place-items-center has-[:focus-visible]:outline has-[:focus-visible]:outline-2">
              <input type="radio" name="rating" value={n} className="sr-only" checked={rating === n} onChange={() => setRating(n)} />
              <span className="sr-only">{n} out of 5</span>
              <Star strokeWidth={1.3} fill={n <= rating ? "currentColor" : "none"} aria-hidden />
            </label>
          ))}
        </div>
        {errors.rating && <p className="text-wine">{errors.rating}</p>}
      </fieldset>
      <Field label="Name to show" name="name" defaultValue={user?.displayName ?? ""} error={errors.name} autoComplete="given-name" />
      <Field label="Your review" name="text" as="textarea" rows={5} error={errors.text} hint="What does it smell like to you, and when do you wear it?" />
      {problem && <Notice tone="error">{problem}</Notice>}
      <button className="btn btn-ink" disabled={state === "sending"}>{state === "sending" ? "Sending review" : "Send review"}</button>
    </form>
  );
}
