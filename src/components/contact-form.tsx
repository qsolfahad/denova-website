"use client";
import { useState } from "react";
import { api, messageOf } from "@/lib/api";
import { contactSchema, fieldErrors } from "@/lib/schemas";
import { Field, Notice } from "./form";

export function ContactForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  if (state === "sent") return <div className="self-start"><Notice tone="ok">Your message is with us. We will reply to the email address you gave.</Notice></div>;
  return (
    <form
      noValidate
      className="space-y-5 bg-white p-6 md:p-10"
      onSubmit={async (e) => {
        e.preventDefault();
        const parsed = contactSchema.safeParse(Object.fromEntries(new FormData(e.currentTarget)));
        setProblem("");
        if (!parsed.success) return setErrors(fieldErrors(parsed.error));
        setErrors({});
        setState("busy");
        try {
          await api("/api/contact", "POST", parsed.data);
          setState("sent");
        } catch (error) {
          setProblem(messageOf(error));
          setState("idle");
        }
      }}
    >
      <Field label="Name" name="name" autoComplete="name" error={errors.name} />
      <Field label="Email address" name="email" type="email" autoComplete="email" error={errors.email} />
      <Field as="textarea" rows={7} label="Message" name="message" error={errors.message} />
      <div className="hidden" aria-hidden="true"><label>Leave this empty<input name="website" tabIndex={-1} autoComplete="off" /></label></div>
      {problem && <Notice tone="error">{problem}</Notice>}
      <button className="btn btn-ink" disabled={state === "busy"}>{state === "busy" ? "Sending message" : "Send message"}</button>
    </form>
  );
}
