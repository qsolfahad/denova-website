"use client";
import type { CartItems } from "./schemas";

/** Small checkout notes kept for this browser tab only. */
const read = (key: string) => {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
};
const write = (key: string, value: string | null) => {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch {
    // Storage blocked: checkout still works, only the refresh safety net is lost.
  }
};

const REQUEST = "denova.request";
/** The same bag keeps the same id, even after a refresh, so a lost reply can't lead to a second order. */
export function requestIdFor(items: CartItems): string {
  const bag = JSON.stringify(items);
  const saved = JSON.parse(read(REQUEST) ?? "null") as { id: string; bag: string } | null;
  if (saved?.bag === bag) return saved.id;
  const id = crypto.randomUUID();
  write(REQUEST, JSON.stringify({ id, bag }));
  return id;
}
export const clearRequestId = () => write(REQUEST, null);

export const rememberOrder = (number: string, email: string) => write(`denova.order.${number}`, email);
export const recallOrder = (number: string) => read(`denova.order.${number}`);
