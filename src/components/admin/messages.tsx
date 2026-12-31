"use client";
import { useState } from "react";
import { api, messageOf } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import type { Message } from "@/lib/schemas";
import { Notice } from "../form";
import { Loading } from "./loading";
import { useLoad } from "./use-load";

export function MessageList() {
  const { data, error, reload } = useLoad<{ messages: Message[] }>("/api/admin/messages");
  const [problem, setProblem] = useState("");
  return (
    <div className="max-w-4xl">
      <h1 className="display-md">Messages</h1>
      {problem && <div className="mt-5"><Notice tone="error">{problem}</Notice></div>}
      <div className="mt-8">
        {!data ? <Loading error={error} retry={reload} /> : !data.messages.length ? <p>No messages yet. Notes sent from the contact page appear here.</p> : (
          <ul className="space-y-4">
            {[...data.messages].sort((a, b) => Number(a.handled) - Number(b.handled)).map((m) => (
              <li key={m.id} className={`p-6 ${m.handled ? "border border-ink/25" : "bg-white"}`}>
                <p><strong className="font-medium">{m.name}</strong>, <a className="link break-all" href={`mailto:${m.email}`}>{m.email}</a>, {formatDateTime(m.createdAt)}</p>
                <p className="mt-3 whitespace-pre-line break-words text-lg">{m.message}</p>
                <button className="link mt-2 min-h-11" onClick={async () => { setProblem(""); try { await api(`/api/admin/messages/${m.id}`, "PATCH", { handled: !m.handled }); await reload(); } catch (e) { setProblem(messageOf(e)); } }}>{m.handled ? "Mark as not answered" : "Mark as answered"}</button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
