import type { CSSProperties } from "react";

type Client = { name: string; logo?: { src: string; width: number; height: number; show: number } };

/** `width`/`height` are the file's own size; `show` is the height on desktop, set by eye so all logos weigh the same. */
const logo = (file: string, width: number, height: number, show: number) => ({ src: `/images/clients/${file}.webp`, width, height, show });

/** Business clients. One without a logo file is shown by name, in the site's own type (never an invented logo). */
const CLIENTS: Client[] = [
  { name: "סלקום", logo: logo("cellcom", 443, 160, 50) },
  { name: "אלביט מערכות", logo: logo("elbit", 460, 160, 54) },
  { name: "משרד ראש הממשלה" },
  { name: "ארומה", logo: logo("aroma", 176, 176, 62) },
  { name: "עיריית טירת כרמל", logo: logo("tirat-carmel", 331, 176, 72) },
  { name: "ויצו חיפה", logo: logo("wizo", 271, 176, 66) },
  { name: "אלה הנדסה" },
  { name: "מרכז השלטון המקומי", logo: logo("local-government", 277, 176, 78) },
  { name: "בית אקשטיין", logo: logo("beit-eckstein", 398, 176, 62) },
  { name: "אחים עזורי" },
  { name: "גני שרונים אבן יהודה", logo: logo("ganei-sharonim", 230, 176, 78) },
  { name: "גזפרו ליסינג", logo: logo("gaspro", 461, 160, 54) },
  { name: "חמדת נוף ים" },
  { name: "קומיוניטי, בונים קהילות", logo: logo("community", 480, 132, 50) },
  { name: "לבנון את קוגן", logo: logo("levanon-kogan", 480, 40, 18) },
  { name: 'בית התמ"א 38' },
  { name: "סמארטווין", logo: logo("smartwin", 480, 83, 30) },
  { name: "ד.י.א. נכסי סיעוד" },
];

function LogoSet({ copy = false }: { copy?: boolean }) {
  return (
    <ul className="m-0 flex list-none items-center gap-12 p-0 pe-12 lg:gap-18 lg:pe-18" aria-hidden={copy || undefined}>
      {CLIENTS.map(({ name, logo }) => (
        <li key={name} dir="rtl" className="flex flex-none items-center">
          {logo ? (
            <img
              src={logo.src}
              width={logo.width}
              height={logo.height}
              alt={copy ? "" : `לוגו ${name}`}
              loading="lazy"
              decoding="async"
              className="block h-[calc(var(--show)*0.8)] w-auto max-w-none lg:h-(--show)"
              style={{ "--show": `${logo.show / 16}rem` } as CSSProperties}
            />
          ) : (
            <span className="fs-20 font-bold whitespace-nowrap text-foreground lg:fs-24">{name}</span>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Client logos gliding in one row, fading out at both edges. The row holds the same set twice, so the loop has no seam. */
export function ClientLogos() {
  return (
    <div className="px-5 pb-6 lg:px-27 lg:pb-10">
      <div className="border-t border-foreground/14 pt-10 lg:pt-12">
        <h3 className="text-center fs-24 font-bold text-foreground lg:fs-32">בין הלקוחות שלנו</h3>
        <div dir="ltr" className="client-logos mt-6 overflow-hidden py-2 lg:mt-8">
          <div className="flex w-max animate-client-logos items-center hover:[animation-play-state:paused]">
            <LogoSet />
            <LogoSet copy />
          </div>
        </div>
      </div>
    </div>
  );
}
