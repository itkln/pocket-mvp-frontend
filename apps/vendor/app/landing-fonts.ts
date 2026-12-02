import { Onest, Unbounded } from "next/font/google";

// Free Google fonts with Cyrillic (ru/ua) and Latin Extended (sk) coverage.
export const displayFont = Unbounded({
  subsets: ["latin", "latin-ext", "cyrillic", "cyrillic-ext"],
  weight: ["400", "500", "600"],
  variable: "--font-display",
  display: "swap",
});

export const textFont = Onest({
  subsets: ["latin", "latin-ext", "cyrillic", "cyrillic-ext"],
  weight: ["400", "500", "600"],
  variable: "--font-text",
  display: "swap",
});

export const landingFontClass = `${displayFont.variable} ${textFont.variable}`;
