"use client";

import { CART_EVENT, GUEST_CART_KEY, guestCartSchema, type GuestCartItem } from "@/lib/validation/cart";

/**
 * Browser-only cart for signed-out visitors (brief §7: localStorage fallback).
 * Product ids and quantities only, never prices. Every access is guarded:
 * storage can be unavailable (private mode, blocked site data).
 */
export function readGuestCart(): GuestCartItem[] {
  try {
    const raw = window.localStorage.getItem(GUEST_CART_KEY);
    if (!raw) return [];
    const parsed = guestCartSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : [];
  } catch {
    return [];
  }
}

function write(items: GuestCartItem[]): void {
  try {
    if (items.length === 0) window.localStorage.removeItem(GUEST_CART_KEY);
    else window.localStorage.setItem(GUEST_CART_KEY, JSON.stringify(items));
  } catch {
    // Storage unavailable: the cart simply won't persist.
  }
  window.dispatchEvent(new Event(CART_EVENT));
}

export function addGuestItem(productId: string, quantity: number): void {
  const items = readGuestCart();
  const existing = items.find((i) => i.productId === productId);
  if (existing) existing.quantity = Math.min(9999, existing.quantity + quantity);
  else items.push({ productId, quantity });
  write(items.slice(0, 100));
}

export function setGuestQuantity(productId: string, quantity: number): void {
  const items = readGuestCart()
    .map((i) => (i.productId === productId ? { ...i, quantity: Math.min(9999, quantity) } : i))
    .filter((i) => i.quantity > 0);
  write(items);
}

export const clearGuestCart = () => write([]);

export const guestCartCount = () => readGuestCart().reduce((n, i) => n + i.quantity, 0);

/** useSyncExternalStore subscription: same-tab changes and other tabs. */
export function subscribeGuestCart(onChange: () => void): () => void {
  const onStorage = (e: StorageEvent) => e.key === GUEST_CART_KEY && onChange();
  window.addEventListener(CART_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CART_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}
