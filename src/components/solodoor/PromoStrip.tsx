import { useEffect, useState } from "react";

import { Icon } from "./Icon";
import { usePromoItems } from "./content/nav";
import { promoItems } from "./data";
import { PromoBar } from "./promo/PromoBar";
import { usePromoActive } from "./promo/promo";

/** The strip above the header: the running offer while there is one, the regular messages otherwise. */
export function PromoStrip() {
  const active = usePromoActive();
  const [ended, setEnded] = useState(false);
  // Inside the admin's editor the regular messages are shown, so they can still be edited.
  const [editor, setEditor] = useState(false);
  useEffect(() => setEditor(window.self !== window.top), []);
  return active && !ended && !editor ? <PromoBar onEnd={() => setEnded(true)} /> : <MessageStrip />;
}

function MessageStrip() {
  // The messages (editable in the admin) repeated four times, so the marquee loops without a seam.
  const items = usePromoItems(promoItems);
  const loop = [...items, ...items, ...items, ...items];
  return (
    <div data-edit-section="promo" data-edit-label="פס מבצעים" className="flex h-9 items-center justify-center bg-primary text-primary-foreground">
      <div className="group relative h-9 w-full overflow-hidden">
        <div
          dir="ltr"
          className="absolute top-0 left-0 flex h-9 w-max animate-promo-marquee items-center gap-30 fs-14 font-medium tracking-[0.01em] whitespace-nowrap will-change-transform group-hover:[animation-play-state:paused] lg:fs-16"
        >
          {loop.map((item, i) => (
            <div key={i} className="contents">
              <div dir="rtl" className="flex flex-none items-center gap-2.5">
                <Icon name={item.icon} size={16} />
                <span>{item.label}</span>
              </div>
              <span className="h-3.5 w-px flex-none bg-foreground opacity-35" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
