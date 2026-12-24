import { useEffect, useRef, useState } from "react";

import { Link } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

import { Icon } from "./Icon";
import { motionStopped } from "./accessibility/a11y";
import { Container, CoverImage } from "./primitives";
import { HOME_BEFORE_AFTER, HOME_BEFORE_AFTER_DEFAULTS } from "./content/home";
import { useSection } from "./content/sections";
import { EF, useEditMark } from "./content/layout";

export interface BeforeAfterPair {
  name: string;
  desc: string;
  before: string;
  after: string;
}

/** Counts 0 -> 1 with an ease-out curve, once the element scrolls into view. */
function useCountUp<T extends HTMLElement>(duration = 1600) {
  const ref = useRef<T>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const run = () => {
      // With "stop animations" on, the figures stand at their value.
      if (motionStopped()) {
        setProgress(1);
        return;
      }
      const t0 = performance.now();
      const tick = (now: number) => {
        const p = Math.min(1, (now - t0) / duration);
        setProgress(1 - Math.pow(1 - p, 3));
        if (p < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    if (!("IntersectionObserver" in window)) {
      run();
      return () => cancelAnimationFrame(raf);
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          io.disconnect();
          run();
        }
      },
      { threshold: 0.35 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [duration]);

  return { ref, progress };
}

const PHOTO_SIZES = "(min-width: 1024px) 400px, 84vw";
/** Smaller moves count as a tap or a click, not as a drag. */
const DRAG_FROM = 4;

/**
 * One job. Dragging sideways anywhere on the photo moves the divider and a tap brings it to the finger;
 * an up or down swipe is left to the browser, so the page scrolls over the photo as usual.
 */
function CompareCard({ pair, field }: { pair: BeforeAfterPair; field?: string }) {
  const mark = useEditMark();
  const f = (name: string) => (field ? `${field}.${name}` : "");
  // Share of the frame (measured from the right edge) that shows the "before" photo.
  const [pct, setPct] = useState(50);
  const drag = useRef<{ x: number; pct: number; moved: boolean } | null>(null);

  const clamp = (value: number) => Math.max(0, Math.min(100, value));
  const at = (el: HTMLElement, x: number) => {
    const rect = el.getBoundingClientRect();
    return clamp(((rect.right - x) / rect.width) * 100);
  };

  return (
    <div data-card className="flex w-[84%] flex-none snap-start flex-col overflow-hidden rounded-[0.5rem] border border-border bg-background lg:w-[calc((100%-3rem)/3)]">
      <div
        onPointerDown={(e) => {
          if (e.pointerType === "mouse" && e.button !== 0) return;
          drag.current = { x: e.clientX, pct, moved: false };
        }}
        onPointerMove={(e) => {
          const d = drag.current;
          if (!d) return;
          const dx = e.clientX - d.x;
          if (!d.moved) {
            if (Math.abs(dx) < DRAG_FROM) return;
            d.moved = true;
            e.currentTarget.setPointerCapture(e.pointerId);
          }
          // The mouse carries the divider itself; a finger moves it from where it stands, so it never jumps.
          setPct(e.pointerType === "mouse" ? at(e.currentTarget, e.clientX) : clamp(d.pct - (dx / e.currentTarget.clientWidth) * 100));
        }}
        onPointerUp={(e) => {
          if (drag.current && !drag.current.moved) setPct(at(e.currentTarget, e.clientX));
          drag.current = null;
        }}
        onPointerCancel={() => (drag.current = null)}
        onPointerLeave={() => {
          if (!drag.current?.moved) drag.current = null;
        }}
        className="relative aspect-square cursor-ew-resize touch-pan-y overflow-hidden bg-muted select-none"
      >
        <CoverImage {...(field ? mark(f("after")) : {})} src={pair.after} sizes={PHOTO_SIZES} loading="lazy" alt={`${pair.name}, אחרי`} />
        <CoverImage
          {...(field ? mark(f("before")) : {})}
          src={pair.before}
          sizes={PHOTO_SIZES}
          loading="lazy"
          alt={`${pair.name}, לפני`}
          style={{ clipPath: `inset(0 0 0 ${100 - pct}%)` }}
        />
        <span className="pointer-events-none absolute inset-y-0 z-1 w-0.5 translate-x-1/2 bg-background" style={{ right: `${pct}%` }}>
          <span
            role="slider"
            tabIndex={0}
            aria-label={`${pair.name}, כמה מהתמונה מציג את המצב לפני`}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(pct)}
            onKeyDown={(e) => {
              const step = e.key === "ArrowLeft" ? 5 : e.key === "ArrowRight" ? -5 : 0;
              if (!step) return;
              e.preventDefault();
              setPct((p) => clamp(p + step));
            }}
            className="absolute top-1/2 left-1/2 flex size-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center gap-1 rounded-full bg-background text-foreground shadow-handle"
          >
            <Icon name="AngleRight" size={14} />
            <Icon name="AngleLeft" size={14} />
          </span>
        </span>
        <span className="pointer-events-none absolute top-4 right-4 rounded-full bg-foreground px-3.5 py-[0.4375rem] fs-15 font-semibold tracking-[0.1em] text-background">
          לפני
        </span>
        <span className="pointer-events-none absolute top-4 left-4 rounded-full bg-primary px-3.5 py-[0.4375rem] fs-15 font-semibold tracking-[0.1em] text-primary-foreground">
          אחרי
        </span>
      </div>
      <div className="px-6 pt-5.5 pb-6.5 text-center">
        <h3 className="block fs-20 font-medium text-foreground lg:fs-22">{field ? <EF f={f("name")}>{pair.name}</EF> : pair.name}</h3>
        <span className="mt-2 block fs-16 leading-[1.6] text-foreground">{field ? <EF f={f("desc")}>{pair.desc}</EF> : pair.desc}</span>
      </div>
    </div>
  );
}

/**
 * The jobs in one row: arrows page through them, and a finger swipes the row by the text under the photos
 * (on a photo, a sideways drag compares). The row stands still, so nothing pulls against the drag.
 * `field` names the list in the editor ("pairs"), so a card's texts and pictures can be clicked there.
 */
export function BeforeAfterCarousel({ pairs, field }: { pairs: BeforeAfterPair[]; field?: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [view, setView] = useState({ index: 0, start: true, end: false, fits: false });

  /** The width of a card with the gap after it. */
  const step = () => {
    const cards = track.current?.querySelectorAll<HTMLElement>("[data-card]");
    if (!cards?.length) return 0;
    return cards.length > 1 ? Math.abs(cards[1].offsetLeft - cards[0].offsetLeft) : cards[0].offsetWidth;
  };

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const read = () => {
      // The page is RTL, so scrollLeft runs from 0 down to negative values.
      const pos = Math.abs(el.scrollLeft);
      const max = el.scrollWidth - el.clientWidth;
      const end = pos >= max - 4;
      const next = { index: end ? pairs.length - 1 : Math.round(pos / (step() || 1)), start: pos <= 4, end, fits: max <= 4 };
      setView((v) => (v.index === next.index && v.start === next.start && v.end === next.end && v.fits === next.fits ? v : next));
    };
    read();
    el.addEventListener("scroll", read, { passive: true });
    window.addEventListener("resize", read);
    return () => {
      el.removeEventListener("scroll", read);
      window.removeEventListener("resize", read);
    };
  }, [pairs.length]);

  const page = (dir: 1 | -1) => track.current?.scrollBy({ left: -dir * step(), behavior: motionStopped() ? "auto" : "smooth" });

  const arrow =
    "inline-flex size-12 flex-none cursor-pointer items-center justify-center rounded-full bg-secondary p-0 text-secondary-foreground transition-opacity duration-240 ease-standard disabled:cursor-default disabled:opacity-35";

  return (
    <Container className="mt-10 lg:mt-14">
      <div ref={track} className="scrollbar-none -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto overflow-y-hidden px-5 lg:mx-0 lg:scroll-px-0 lg:gap-6 lg:px-0">
        {pairs.map((pair, i) => (
          <CompareCard key={i} pair={pair} field={field && `${field}.${i}`} />
        ))}
      </div>
      {!view.fits && (
        <div className="mt-6 flex items-center justify-center gap-5">
          <button type="button" aria-label="העבודה הקודמת" disabled={view.start} onClick={() => page(-1)} className={arrow}>
            <Icon name="AngleRight" size={16} />
          </button>
          <span className="flex items-center gap-2 lg:hidden" aria-hidden="true">
            {pairs.map((_, i) => (
              <span key={i} className={cn("size-2 rounded-full transition-colors duration-240", i === view.index ? "bg-foreground" : "bg-sand-deep")} />
            ))}
          </span>
          <button type="button" aria-label="העבודה הבאה" disabled={view.end} onClick={() => page(1)} className={arrow}>
            <Icon name="AngleLeft" size={16} />
          </button>
        </div>
      )}
    </Container>
  );
}

export function BeforeAfter() {
  const c = useSection(HOME_BEFORE_AFTER, HOME_BEFORE_AFTER_DEFAULTS);

  const { ref: statsRef, progress } = useCountUp<HTMLDivElement>();

  return (
    <section data-reveal className="overflow-hidden pt-14 pb-16 lg:pt-24 lg:pb-26">
      <Container>
        <div className="flex flex-col items-center text-center">
          <span className="fs-18 font-medium tracking-[0.02em] text-clay lg:fs-22"><EF f="kicker">{c.kicker}</EF></span>
          <h2 className="mt-4.5 fs-34 leading-[1.1] font-bold tracking-[-0.02em] text-foreground lg:fs-58">
            <EF f="title">{c.title}</EF>
          </h2>
          <p className="mt-4 max-w-[66ch] fs-18 leading-[1.7] font-medium text-foreground">
            <EF f="text">{c.text}</EF>
          </p>
        </div>
      </Container>

      <BeforeAfterCarousel pairs={c.pairs} field="pairs" />

      <Container>
        <div
          ref={statsRef}
          className="-mx-5 mt-12 grid grid-cols-2 border-y border-border bg-background lg:-mx-27 lg:mt-16 lg:grid-cols-4"
        >
          {c.figures.map((figure, i) => (
            <div key={i} className="flex flex-col items-center gap-2 px-4.5 py-6 text-center lg:py-8.5">
              <span className="fs-34 leading-none font-bold text-foreground lg:fs-44">
                {Math.round((Number(figure.to) || 0) * progress)}
                {figure.suffix}
              </span>
              <span className="fs-16 font-medium text-foreground"><EF f={`figures.${i}.label`}>{figure.label}</EF></span>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center gap-4">
          <Button asChild className="w-full px-11 py-4.5 lg:w-auto">
            <Link to="/טפט-לפי-סגנון/$style" params={{ style: "מומלצים" }}>
              <span><EF f="cta">{c.cta}</EF></span>
              <Icon name="ArrowLeft" size={16} />
            </Link>
          </Button>
        </div>
      </Container>
    </section>
  );
}
