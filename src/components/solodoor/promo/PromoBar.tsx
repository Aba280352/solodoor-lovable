import { useState } from "react";

import { Icon } from "../Icon";
import { PROMO, SELF_INSTALL_ONLY, claimPromo, usePromoLeft } from "./promo";

const two = (n: number) => String(n).padStart(2, "0");

/** The strip at the top of every page while the offer runs: the discount, the code (a click copies it) and the time left. */
export function PromoBar({ onEnd }: { onEnd: () => void }) {
  const left = usePromoLeft(onEnd);
  const [copied, setCopied] = useState(false);
  // Counted in the browser only; until then zeros hold the place.
  const seconds = Math.floor((left ?? 0) / 1000);
  const days = Math.floor(seconds / 86_400);
  const clock = [Math.floor(seconds / 3600) % 24, Math.floor(seconds / 60) % 60, seconds % 60].map(two).join(":");

  async function copy() {
    claimPromo();
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2400);
    try {
      await navigator.clipboard.writeText(PROMO.code);
    } catch {
      // Copying can be refused; the code is on screen and is filled in at the checkout anyway.
    }
  }

  return (
    <div className="bg-secondary font-semibold text-secondary-foreground">
      <div className="mx-auto flex min-h-11 flex-wrap items-center justify-center gap-x-5 gap-y-1.5 px-4 py-2 text-center fs-14 leading-[1.3] lg:gap-x-8 lg:fs-16">
        <span>
          <b>{PROMO.percent}% הנחה לרכישה ראשונה</b>, {SELF_INSTALL_ONLY}
        </span>
        <button
          type="button"
          onClick={copy}
          aria-label={`העתקת הקוד ${PROMO.code}`}
          className="inline-flex min-h-7 cursor-pointer items-center gap-2 rounded-[0.3125rem] border border-dashed border-secondary-foreground px-3 font-bold tracking-[0.06em]"
        >
          <span dir="ltr" aria-live="polite">{copied ? "הקוד הועתק" : PROMO.code}</span>
          {copied && <Icon name="Check" size={14} />}
        </button>
        <span role="timer" aria-label="הזמן שנשאר למבצע" className="inline-flex items-center gap-1.5 tabular-nums">
          <span>{left === null ? "00" : days} ימים</span>
          <span dir="ltr">{clock}</span>
        </span>
      </div>
    </div>
  );
}
