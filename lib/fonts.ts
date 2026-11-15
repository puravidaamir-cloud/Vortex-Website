import { Barlow_Condensed, Inter, Vazirmatn } from "next/font/google";
import { cn } from "@/lib/utils";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

// Condensed industrial display face for headings, SKUs and stat figures.
const barlowCondensed = Barlow_Condensed({
  variable: "--font-barlow-condensed",
  subsets: ["latin", "latin-ext"],
  weight: ["500", "600", "700"],
  display: "swap",
});

// Persian (Farsi) text face. Inter and Barlow have no Arabic-script glyphs.
const vazirmatn = Vazirmatn({
  variable: "--font-vazirmatn",
  subsets: ["arabic", "latin"],
  display: "swap",
});

/** Font CSS variables for a root layout's <html> element. */
export const fontVariables = cn(inter.variable, barlowCondensed.variable, vazirmatn.variable);
