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
  const units: [string, number][] = [
    ["ימים", Math.floor(seconds / 86_400)],
    ["שעות", Math.floor(seconds / 3600) % 24],
    ["דקות", Math.floor(seconds / 60) % 60],
    ["שניות", seconds % 60],
  ];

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
    <div className="bg-secondary text-secondary-foreground">
      <div className="mx-auto flex flex-col items-center justify-center gap-x-8 gap-y-2 px-4 py-2 lg:min-h-14 lg:flex-row">
        <div className="flex items-center gap-3 lg:gap-5">
          <span className="flex flex-col leading-[1.25] lg:flex-row lg:items-baseline lg:gap-2">
            <b className="fs-16 lg:fs-18">{PROMO.percent}% הנחה לרכישה ראשונה</b>
            <span className="fs-14 font-semibold lg:fs-16">{SELF_INSTALL_ONLY}</span>
          </span>
          <button
            type="button"
            onClick={copy}
            aria-label={`העתקת הקוד ${PROMO.code}`}
            className="inline-flex min-h-9 flex-none cursor-pointer items-center gap-2 rounded-md border border-dashed border-secondary-foreground px-3 fs-16 font-bold tracking-[0.08em] lg:px-4 lg:fs-18"
          >
            <span dir="ltr" aria-live="polite">{copied ? "הקוד הועתק" : PROMO.code}</span>
            {copied && <Icon name="Check" size={14} />}
          </button>
        </div>
        <div role="timer" aria-label="הזמן שנשאר למבצע" className="flex items-center gap-1.5 lg:gap-2">
          {units.map(([label, value]) => (
            <span key={label} className="inline-flex items-center gap-1.5 rounded-md bg-foreground/20 px-2.5 py-1 leading-[1.2] lg:px-3">
              <span className="fs-14 font-semibold">{label}</span>
              <span dir="ltr" className="min-w-[1.35em] text-center fs-16 font-bold tabular-nums lg:fs-18">{two(value)}</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
