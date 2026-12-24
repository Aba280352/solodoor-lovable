import { useRef, type ReactNode } from "react";

import { useContentProtection } from "@/hooks/use-content-protection";
import { useSectionReveal } from "@/hooks/use-section-reveal";
import { useSmoothWheel } from "@/hooks/use-smooth-wheel";
import { useViewportScale } from "@/hooks/use-viewport-scale";

import { PromoStrip } from "./PromoStrip";
import { QuizDialog } from "./QuizDialog";
import { SiteFooter } from "./SiteFooter";
import { SiteHeader } from "./SiteHeader";
import { WhatsAppFloat } from "./WhatsAppFloat";
import { AccessibilityWidget } from "./accessibility/AccessibilityWidget";
import { PromoOffer } from "./promo/PromoOffer";
import { QuizProvider } from "./quiz-context";

/** Everything every page shares: promo strip, header, footer, the quiz, the floating buttons and the motion hooks. */
export function PageShell({ children }: { children: ReactNode }) {
  const pageRef = useRef<HTMLDivElement>(null);
  useViewportScale();
  useContentProtection();
  useSectionReveal(pageRef);
  useSmoothWheel();

  return (
    <QuizProvider>
      <div ref={pageRef} dir="rtl" className="min-h-dvh w-full overflow-x-clip bg-page-texture font-sans text-foreground">
        <PromoStrip />
        <SiteHeader />
        <main>{children}</main>
        <SiteFooter />
      </div>
      <QuizDialog />
      <PromoOffer />
      <WhatsAppFloat />
      <AccessibilityWidget />
    </QuizProvider>
  );
}
