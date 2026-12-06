import { Unbounded } from "next/font/google";

// The Pocket wordmark font, the same as the landing logo (Cyrillic and Latin Extended included).
export const brandFont = Unbounded({
  subsets: ["latin", "latin-ext", "cyrillic", "cyrillic-ext"],
  weight: ["600"],
  variable: "--font-brand",
  display: "swap",
});
