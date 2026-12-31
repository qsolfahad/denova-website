"use client";
import type { User } from "firebase/auth";
import { MotionConfig } from "framer-motion";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useCartItems } from "@/lib/cart";
import { getClientAuth, isAuthConfigured } from "@/lib/firebase-client";
import { calculateTotals } from "@/lib/pricing";
import type { Product, Settings } from "@/lib/schemas";

/* ---------- Account ---------- */
type AuthState = { status: "loading" | "in" | "out"; user: User | null; isAdmin: boolean; refresh: () => Promise<void> };
const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<Omit<AuthState, "refresh">>({
    status: isAuthConfigured ? "loading" : "out",
    user: null,
    isAdmin: false,
  });

  const load = useCallback(async (user: User | null, force = false) => {
    if (!user) return setState({ status: "out", user: null, isAdmin: false });
    const { claims } = await user.getIdTokenResult(force);
    setState({ status: "in", user, isAdmin: claims.admin === true });
  }, []);

  useEffect(() => {
    if (!isAuthConfigured) return;
    let stop = () => {};
    let cancelled = false;
    void (async () => {
      const [auth, { onIdTokenChanged }] = await Promise.all([getClientAuth(), import("firebase/auth")]);
      if (cancelled) return;
      stop = onIdTokenChanged(auth, (user) => void load(user).catch(() => load(null)));
    })().catch(() => setState({ status: "out", user: null, isAdmin: false }));
    return () => {
      cancelled = true;
      stop();
    };
  }, [load]);

  const refresh = useCallback(async () => {
    const auth = await getClientAuth();
    await auth.currentUser?.reload();
    await load(auth.currentUser, true);
  }, [load]);

  const value = useMemo(() => ({ ...state, refresh }), [state, refresh]);
  return (
    <AuthContext.Provider value={value}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </AuthContext.Provider>
  );
}
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("useAuth must be used inside AuthProvider");
  return value;
}

/* ---------- Shop: catalogue, settings and the open drawer ---------- */
type Panel = "bag" | "menu" | "search" | null;
type ShopState = {
  products: Product[];
  settings: Settings;
  /** False until Firebase is connected: browsing works, ordering is honestly unavailable. */
  live: boolean;
  panel: Panel;
  setPanel: (panel: Panel) => void;
};
const ShopContext = createContext<ShopState | null>(null);

export function ShopProvider({
  products,
  settings,
  live,
  children,
}: Pick<ShopState, "products" | "settings" | "live"> & { children: React.ReactNode }) {
  const [panel, setPanel] = useState<Panel>(null);
  const value = useMemo(() => ({ products, settings, live, panel, setPanel }), [products, settings, live, panel]);
  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}
export function useShop() {
  const value = useContext(ShopContext);
  if (!value) throw new Error("useShop must be used inside ShopProvider");
  return value;
}

/** The bag joined with current catalogue data. */
export function useBag() {
  const { products, settings } = useShop();
  const items = useCartItems();
  return useMemo(() => {
    const lines = items.flatMap(({ id, quantity }) => {
      const product = products.find((p) => p.id === id);
      return product ? [{ product, quantity }] : [];
    });
    const missing = items.filter((i) => !products.some((p) => p.id === i.id));
    const count = lines.reduce((n, l) => n + l.quantity, 0);
    const totals = calculateTotals(lines.map((l) => ({ unitPrice: l.product.price, quantity: l.quantity })), settings);
    return { items, lines, missing, count, ...totals };
  }, [items, products, settings]);
}
