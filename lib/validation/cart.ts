import { z } from "zod";

const productId = z.string().min(1).max(40);
const quantity = z.number().int().min(1).max(9999);

export const cartItemSchema = z.object({ productId, quantity });
export const setQuantitySchema = z.object({ productId, quantity: z.number().int().min(0).max(9999) });
export const guestCartSchema = z.array(cartItemSchema).max(100);

/** Guest cart kept in localStorage until the visitor signs in. */
export const GUEST_CART_KEY = "vortex.cart.v1";
export const CART_EVENT = "vortex:cart";
export type GuestCartItem = z.infer<typeof cartItemSchema>;
