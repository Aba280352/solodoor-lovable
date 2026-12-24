import { BeforeAfterCarousel } from "../BeforeAfter";
import { DOORS_BEFORE_AFTER, DOORS_BEFORE_AFTER_DEFAULTS } from "../content/doors";
import { HOME_BEFORE_AFTER, HOME_BEFORE_AFTER_DEFAULTS } from "../content/home";
import { KITCHEN_BEFORE_AFTER, KITCHEN_BEFORE_AFTER_DEFAULTS } from "../content/kitchen";
import { useSection } from "../content/sections";
import { Container } from "../primitives";

/** Real jobs, before and after, on a product page: kitchens or doors by what the wallpaper is for, the homepage's jobs otherwise. */
export function ProductBeforeAfter({ surface }: { surface: string }) {
  const doors = useSection(DOORS_BEFORE_AFTER, DOORS_BEFORE_AFTER_DEFAULTS);
  const kitchen = useSection(KITCHEN_BEFORE_AFTER, KITCHEN_BEFORE_AFTER_DEFAULTS);
  const home = useSection(HOME_BEFORE_AFTER, HOME_BEFORE_AFTER_DEFAULTS);
  const c = surface === "door" ? doors : surface === "kitchen" ? kitchen : home;
  if (!c.pairs.length) return null;
  return (
    <section data-reveal className="overflow-hidden pt-14 pb-16 lg:pt-20 lg:pb-22">
      <Container>
        <div className="flex flex-col items-center text-center">
          <h2 className="fs-34 leading-[1.1] font-bold tracking-[-0.02em] text-foreground lg:fs-52">{c.title}</h2>
          <p className="mt-4 max-w-[60ch] fs-18 leading-[1.7] font-medium text-pretty text-foreground">{c.text}</p>
        </div>
      </Container>
      <BeforeAfterCarousel pairs={c.pairs} />
    </section>
  );
}
