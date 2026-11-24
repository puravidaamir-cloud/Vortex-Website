"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Sticky site header. At the top of the page it is a light frosted bar; once the
 * page scrolls it turns more opaque and gains a soft shadow and hairline, so it
 * reads clearly over any section. Height never changes, so nothing below shifts.
 */
export function HeaderShell({ children }: { children: ReactNode }) {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > 8);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <header
      data-scrolled={scrolled || undefined}
      className={cn(
        "sticky top-0 z-40 border-b border-transparent bg-white/75 backdrop-blur-xl backdrop-saturate-150 transition-[background-color,box-shadow,border-color] duration-300",
        "data-[scrolled]:border-navy/10 data-[scrolled]:bg-white/90 data-[scrolled]:shadow-[0_10px_30px_-18px_rgba(11,37,69,0.45)]",
      )}
    >
      {children}
    </header>
  );
}
