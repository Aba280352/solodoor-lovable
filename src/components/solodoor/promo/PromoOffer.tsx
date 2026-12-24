import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "@/components/ui/dialog";

import { Icon } from "../Icon";
import { responsive } from "../responsive";
import { PROMO, SELF_INSTALL_ONLY, claimPromo, markPromoSeen, msUntilPopup, promoActive, promoSeen } from "./promo";

const UNITS = [
  { label: "ימים", ms: 86_400_000, wrap: Infinity },
  { label: "שעות", ms: 3_600_000, wrap: 24 },
  { label: "דקות", ms: 60_000, wrap: 60 },
  { label: "שניות", ms: 1_000, wrap: 60 },
];

/** The time left, second by second. */
function Countdown({ onEnd }: { onEnd: () => void }) {
  const [left, setLeft] = useState(() => PROMO.endsAt - Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => {
      const next = PROMO.endsAt - Date.now();
      setLeft(next);
      if (next <= 0) onEnd();
    }, 1000);
    return () => window.clearInterval(timer);
  }, [onEnd]);
  return (
    <div role="timer" className="flex w-full divide-x divide-border">
      {UNITS.map((unit) => {
        const value = Math.floor(Math.max(0, left) / unit.ms) % unit.wrap;
        return (
          <span key={unit.label} className="flex flex-1 flex-col items-center gap-1">
            <span className="fs-28 leading-none font-bold text-foreground tabular-nums lg:fs-32">{String(value).padStart(2, "0")}</span>
            <span className="fs-14 leading-none text-foreground">{unit.label}</span>
          </span>
        );
      })}
    </div>
  );
}

/** Not a moment to interrupt: another window is open, the visitor is typing, the tab is in the background or this is the admin's editor. */
const occupied = () =>
  document.hidden ||
  !!document.querySelector('[role="dialog"]') ||
  !!document.activeElement?.matches("input, textarea, select, [contenteditable=true]");

/**
 * The New Year offer: a round button that stays above the WhatsApp button, and the pop-up with the coupon code.
 * The pop-up also opens by itself, once per visitor, 30 seconds after they arrive.
 */
export function PromoOffer() {
  // Decided in the browser only: the server's page is cached and does not know the time.
  const [active, setActive] = useState(false);
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!promoActive()) return;
    setActive(true);
    if (promoSeen() || window.self !== window.top) return;
    let timer = 0;
    const tryOpen = () => {
      if (promoSeen() || !promoActive()) return;
      if (occupied()) timer = window.setTimeout(tryOpen, 5000);
      else change(true);
    };
    timer = window.setTimeout(tryOpen, msUntilPopup());
    return () => window.clearTimeout(timer);
  }, []);

  function change(next: boolean) {
    setOpen(next);
    if (next) markPromoSeen();
    else setCopied(false);
  }

  async function copy() {
    claimPromo();
    setCopied(true);
    try {
      await navigator.clipboard.writeText(PROMO.code);
    } catch {
      // Copying can be refused; the code is on screen and is filled in at the checkout anyway.
    }
  }

  if (!active) return null;
  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogTrigger
        dir="rtl"
        aria-label={`${PROMO.percent}% הנחה לרכישה ראשונה, ${SELF_INSTALL_ONLY}, לקבלת הקוד`}
        className="fixed right-4 bottom-20 z-40 flex size-12 cursor-pointer flex-col items-center justify-center gap-px rounded-full bg-primary font-sans text-primary-foreground shadow-handle transition-transform duration-240 ease-standard hover:scale-105 lg:right-6 lg:bottom-24 lg:size-14"
      >
        <Icon name="Gift" size={16} />
        <span className="text-[0.75rem] leading-none font-bold lg:text-[0.875rem]">{PROMO.percent}%</span>
        <span className="text-[0.625rem] leading-none font-bold lg:text-[0.6875rem]">הנחה</span>
      </DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        overlayClassName="px-3 py-4 lg:px-6"
        className="w-full max-w-110 overflow-hidden rounded-[1rem] font-sans lg:grid lg:max-w-220 lg:grid-cols-[minmax(0,1fr)_22rem]"
      >
        <DialogClose
          aria-label="סגירה"
          className="absolute top-3 left-3 z-10 flex size-11 cursor-pointer items-center justify-center rounded-full bg-background p-0 text-foreground transition-colors duration-240 ease-standard hover:bg-primary"
        >
          <Icon name="Times" size={20} />
        </DialogClose>

        <div className="relative h-32 bg-muted lg:order-2 lg:h-auto">
          <img
            {...responsive("/images/footer-door.webp", "(min-width: 1024px) 40rem, 100vw")}
            alt=""
            className="absolute inset-0 size-full object-cover object-[45%_40%] lg:object-[43%_50%]"
          />
        </div>

        <div className="flex flex-col items-center gap-5 px-5 pt-5 pb-6 text-center lg:gap-6 lg:px-10 lg:py-10">
          <div className="flex flex-col items-center gap-2">
            <span className="inline-flex items-center gap-2 fs-17 font-bold text-foreground">
              לרגל השנה החדשה 2027
              <Icon name="Gift" size={20} />
            </span>
            <DialogTitle className="flex flex-col items-center gap-1.5 font-bold text-foreground">
              <span className="fs-62 leading-none tracking-[-0.02em] text-clay lg:fs-80">{PROMO.percent}% הנחה</span>
              <span className="fs-24 leading-[1.2] text-balance lg:fs-28">על הרכישה הראשונה באתר</span>
              <span className="fs-18 leading-[1.3] lg:fs-20">{SELF_INSTALL_ONLY}</span>
            </DialogTitle>
          </div>

          <div className="flex w-full flex-col gap-2.5">
            <div className="flex w-full items-stretch gap-2 rounded-md bg-sand p-2">
              <span dir="ltr" className="flex flex-1 items-center justify-center fs-24 leading-none font-bold tracking-[0.08em] text-foreground select-all lg:fs-28">
                {PROMO.code}
              </span>
              <Button type="button" onClick={copy} className="px-5 py-3.5 fs-16 font-bold hover:scale-100">
                <span>{copied ? "הקוד הועתק" : "העתקת הקוד"}</span>
                {copied && <Icon name="Check" size={16} />}
              </Button>
            </div>
            <span aria-live="polite" className="fs-15 leading-[1.5] text-pretty text-foreground">
              {copied ? "מעולה, ההנחה תופעל לבד כשתעברו לתשלום." : "מעתיקים את הקוד, וההנחה תופעל לבד בקופה."}
            </span>
          </div>

          <div className="flex w-full flex-col gap-3">
            <span className="fs-16 leading-none font-bold text-foreground">המבצע מסתיים בעוד</span>
            <Countdown onEnd={() => setActive(false)} />
          </div>

          <Button asChild variant="secondary" className="w-full py-3.5 fs-17 font-bold hover:scale-100">
            <Link
              to="/חנות"
              onClick={() => {
                claimPromo();
                change(false);
              }}
            >
              <span>לבחירת עיצוב</span>
              <Icon name="ArrowLeft" size={17} />
            </Link>
          </Button>

          <span className="fs-13 leading-[1.5] text-pretty text-foreground">
            בתוקף עד 31.1.2027, שימוש אחד ללקוח, בהזמנה באתר. ההנחה על מחיר המוצרים, להתקנה עצמית בלבד. לא חלה על הזמנה עם התקנה ועל המשלוח.
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}
