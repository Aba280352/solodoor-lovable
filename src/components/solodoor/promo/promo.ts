/**
 * The New Year 2027 offer: a coupon for the first purchase. This file is the only place its details are kept.
 * The discount itself lives in Shopify under the same code, with the same end date: change both together.
 * After `endsAt` the button, the pop-up and the note in the cart disappear on their own.
 */
import { useSyncExternalStore } from "react";

export const PROMO = {
  code: "SOLO2027",
  percent: 20,
  /** End of 31.1.2027, Israel time. */
  endsAt: Date.parse("2027-01-31T23:59:59+02:00"),
  /** The pop-up opens by itself once per visitor, this long after they arrive. */
  opensAfterMs: 30_000,
};

const SEEN_KEY = "solodoor-promo-seen";
const CLAIMED_KEY = "solodoor-promo-claimed";
const ARRIVED_KEY = "solodoor-promo-arrived";

export const promoActive = () => Date.now() < PROMO.endsAt;

// Storage can be unavailable (private mode): the offer then lives for this page only.
function read(storage: "localStorage" | "sessionStorage", key: string): string | null {
  try {
    return window[storage].getItem(key);
  } catch {
    return null;
  }
}
function write(storage: "localStorage" | "sessionStorage", key: string, value: string) {
  try {
    window[storage].setItem(key, value);
  } catch {
    /* see above */
  }
}

let seen = false;
export const promoSeen = () => seen || read("localStorage", SEEN_KEY) === PROMO.code;
export function markPromoSeen() {
  seen = true;
  write("localStorage", SEEN_KEY, PROMO.code);
}

/** How long is left until the pop-up opens by itself; the count goes on from page to page. */
export function msUntilPopup(): number {
  let arrived = Number(read("sessionStorage", ARRIVED_KEY));
  if (!arrived) {
    arrived = Date.now();
    write("sessionStorage", ARRIVED_KEY, String(arrived));
  }
  return Math.max(0, arrived + PROMO.opensAfterMs - Date.now());
}

let claimed = false;
const listeners = new Set<() => void>();

/** The visitor took the code: it is then filled in at the checkout for them (checkout.ts). */
export function claimPromo() {
  claimed = true;
  write("localStorage", CLAIMED_KEY, PROMO.code);
  listeners.forEach((listener) => listener());
}
export const promoClaimed = () => promoActive() && (claimed || read("localStorage", CLAIMED_KEY) === PROMO.code);

export const usePromoClaimed = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    promoClaimed,
    () => false,
  );
