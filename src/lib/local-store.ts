"use client";
import { useSyncExternalStore } from "react";

/** A small value kept in localStorage, shared by every component and browser tab. */
export function createLocalStore<T>(key: string, initial: T, parse: (value: unknown) => T) {
  let value: T | undefined;
  const listeners = new Set<() => void>();

  const read = (): T => {
    if (value === undefined) {
      try {
        value = parse(JSON.parse(localStorage.getItem(key) ?? "null"));
      } catch {
        value = initial;
      }
    }
    return value;
  };
  const emit = () => listeners.forEach((l) => l());
  const onStorage = (event: StorageEvent) => {
    if (event.key !== key) return;
    value = undefined;
    emit();
  };
  const subscribe = (listener: () => void) => {
    if (listeners.size === 0) window.addEventListener("storage", onStorage);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) window.removeEventListener("storage", onStorage);
    };
  };
  const update = (change: (current: T) => T) => {
    value = change(read());
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      // Private browsing or full storage: keep working from memory.
    }
    emit();
  };
  const useValue = () => useSyncExternalStore(subscribe, read, () => initial);
  return { useValue, update };
}
