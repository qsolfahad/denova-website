"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, messageOf } from "@/lib/api";

/** Loads an admin endpoint, with error and reload. A slow old reply never replaces a newer one. */
export function useLoad<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const latest = useRef(0);
  const reload = useCallback(async () => {
    const id = ++latest.current;
    try {
      const reply = await api<T>(path);
      if (id !== latest.current) return;
      setData(reply);
      setError("");
    } catch (e) {
      if (id === latest.current) setError(messageOf(e));
    }
  }, [path]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is set after the network reply
    void reload();
  }, [reload]);
  return { data, setData, error, reload };
}
