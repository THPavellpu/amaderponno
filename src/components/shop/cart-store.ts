"use client";

import { useSyncExternalStore } from "react";

// The cart lives in the shopper's browser. It holds only product ids and quantities; prices always come from the server.
export type CartItem = { p: string; v: string; q: number };
export type SavedOrder = { n: string; t: string; at: string };

function createStore<T>(key: string, empty: T, clean: (raw: unknown) => T) {
  let value = empty;
  let loaded = false;
  const listeners = new Set<() => void>();
  const load = () => {
    loaded = true;
    try { const raw = localStorage.getItem(key); value = raw ? clean(JSON.parse(raw)) : empty; } catch { value = empty; }
  };
  const emit = () => listeners.forEach((l) => l());
  const onStorage = (e: StorageEvent) => { if (e.key === key) { load(); emit(); } };
  return {
    get: () => { if (!loaded && typeof window !== "undefined") load(); return value; },
    set: (next: T) => { value = next; loaded = true; try { localStorage.setItem(key, JSON.stringify(next)); } catch { /* private mode: keep in memory */ } emit(); },
    subscribe: (cb: () => void) => {
      listeners.add(cb);
      if (listeners.size === 1) window.addEventListener("storage", onStorage);
      return () => { listeners.delete(cb); if (!listeners.size) window.removeEventListener("storage", onStorage); };
    },
    empty,
  };
}

const EMPTY_CART: CartItem[] = [];
const cart = createStore<CartItem[]>("ap_cart_v1", EMPTY_CART, (raw) =>
  Array.isArray(raw)
    ? raw.filter((i): i is CartItem => typeof i?.p === "string" && typeof i?.v === "string" && Number.isInteger(i?.q) && i.q > 0 && i.q <= 50).slice(0, 30)
    : EMPTY_CART,
);

export const useCartItems = () => useSyncExternalStore(cart.subscribe, cart.get, () => EMPTY_CART);
export const useCartCount = () => useCartItems().reduce((n, i) => n + i.q, 0);

export function addToCart(p: string, v: string, q = 1, max = 50) {
  const items = cart.get();
  const existing = items.find((i) => i.p === p && i.v === v);
  const next = existing
    ? items.map((i) => (i === existing ? { ...i, q: Math.min(i.q + q, max, 50) } : i))
    : [...items, { p, v, q: Math.min(q, max, 50) }];
  cart.set(next);
  toast("কার্টে যোগ হয়েছে ✓");
}
/** For "buy now": make sure the item is in the cart with exactly this quantity. */
export function ensureInCart(p: string, v: string, q: number) {
  const items = cart.get();
  cart.set(items.some((i) => i.p === p && i.v === v) ? items.map((i) => (i.p === p && i.v === v ? { ...i, q } : i)) : [...items, { p, v, q }]);
}
export const setQty = (p: string, v: string, q: number) => cart.set(cart.get().map((i) => (i.p === p && i.v === v ? { ...i, q: Math.max(1, Math.min(q, 50)) } : i)));
export const removeItem = (p: string, v: string) => cart.set(cart.get().filter((i) => !(i.p === p && i.v === v)));
export const clearCart = () => cart.set(EMPTY_CART);

// Coupon code the shopper typed on the cart page, carried to checkout.
const coupon = createStore<string>("ap_coupon_v1", "", (raw) => (typeof raw === "string" ? raw.slice(0, 30) : ""));
export const useCoupon = () => useSyncExternalStore(coupon.subscribe, coupon.get, () => "");
export const setCoupon = (code: string) => coupon.set(code);

// Orders placed from this phone, so "my orders" works without an account.
const EMPTY_ORDERS: SavedOrder[] = [];
const orders = createStore<SavedOrder[]>("ap_orders_v1", EMPTY_ORDERS, (raw) =>
  Array.isArray(raw) ? raw.filter((o): o is SavedOrder => typeof o?.n === "string" && typeof o?.t === "string").slice(0, 10) : EMPTY_ORDERS,
);
export const useSavedOrders = () => useSyncExternalStore(orders.subscribe, orders.get, () => EMPTY_ORDERS);
export function rememberOrder(o: SavedOrder) {
  orders.set([o, ...orders.get().filter((x) => x.n !== o.n)].slice(0, 10));
}

// A small message at the bottom of the screen.
let toastText = "";
let toastTimer: ReturnType<typeof setTimeout> | undefined;
const toastListeners = new Set<() => void>();
export function toast(text: string) {
  toastText = text;
  toastListeners.forEach((l) => l());
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastText = ""; toastListeners.forEach((l) => l()); }, 2200);
}
export const useToast = () =>
  useSyncExternalStore((cb) => { toastListeners.add(cb); return () => { toastListeners.delete(cb); }; }, () => toastText, () => "");

/** Saved checkout details (name, phone, address) so a returning customer does not retype them. */
export const addressStore = createStore<Record<string, string>>("ap_addr_v1", {}, (raw) =>
  raw && typeof raw === "object" && !Array.isArray(raw) ? Object.fromEntries(Object.entries(raw as Record<string, unknown>).filter(([, v]) => typeof v === "string") as [string, string][]) : {},
);
