"use client";
import { createLocalStore } from "./local-store";
import { MAX_PER_LINE } from "./pricing";
import type { CartItems } from "./schemas";

/** Only ids and quantities are stored. Prices always come from the catalogue and the server. */
const store = createLocalStore<CartItems>("denova.bag", [], (raw) =>
  Array.isArray(raw)
    ? raw.filter((i) => typeof i?.id === "string" && Number.isInteger(i?.quantity) && i.quantity > 0 && i.quantity <= MAX_PER_LINE)
    : [],
);

export const useCartItems = store.useValue;

const clamp = (n: number, stock: number) => Math.max(0, Math.min(n, MAX_PER_LINE, stock));

export const cart = {
  add: (id: string, quantity: number, stock: number) =>
    store.update((items) => {
      const existing = items.find((i) => i.id === id);
      const next = clamp((existing?.quantity ?? 0) + quantity, stock);
      if (!next) return items;
      return existing ? items.map((i) => (i.id === id ? { id, quantity: next } : i)) : [...items, { id, quantity: next }];
    }),
  set: (id: string, quantity: number, stock: number) =>
    store.update((items) => {
      const next = clamp(quantity, stock);
      return next ? items.map((i) => (i.id === id ? { id, quantity: next } : i)) : items.filter((i) => i.id !== id);
    }),
  remove: (id: string) => store.update((items) => items.filter((i) => i.id !== id)),
  clear: () => store.update(() => []),
};
