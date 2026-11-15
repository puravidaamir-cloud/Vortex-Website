import type { ReactNode } from "react";
import { PageTransition } from "@/components/motion/PageTransition";

/** Remounts on each navigation between public pages, which replays the page transition. */
export default function PublicTemplate({ children }: { children: ReactNode }) {
  return <PageTransition>{children}</PageTransition>;
}
