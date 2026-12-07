"use client";

import { useRef, type ReactNode } from "react";
import gsap from "gsap";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP);

/**
 * The landing page's one orchestrated moment: the headline rises, the phone swings in,
 * then the yellow sticker is slapped on. Skipped entirely for reduced motion.
 */
export function HeroMotion({ children, className }: { children: ReactNode; className?: string }) {
  const scope = useRef<HTMLDivElement>(null);
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap
          .timeline({ defaults: { ease: "power3.out" } })
          .from("[data-hero='line']", { yPercent: 60, autoAlpha: 0, duration: 0.6, stagger: 0.08 })
          .from("[data-hero='cta']", { y: 12, autoAlpha: 0, duration: 0.4 }, "-=0.3")
          .from("[data-hero='phone']", { rotate: 0, y: 60, autoAlpha: 0, duration: 0.7 }, "-=0.45")
          .from(
            "[data-hero='sticker']",
            { scale: 1.5, rotate: -20, autoAlpha: 0, duration: 0.45, ease: "back.out(2.2)" },
            "-=0.2",
          );
      });
      return () => mm.revert();
    },
    { scope },
  );
  return (
    <div ref={scope} className={className}>
      {children}
    </div>
  );
}
