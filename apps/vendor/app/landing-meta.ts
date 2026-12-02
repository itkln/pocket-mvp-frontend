import type { Metadata } from "next";
import type { Locale } from "@pocket/features/pocket/locales";
import { landingCopy, landingPath } from "./landing-copy";

export const landingMetadata = (locale: Locale): Metadata => ({
  title: landingCopy[locale].meta.title,
  description: landingCopy[locale].meta.description,
  alternates: {
    canonical: landingPath(locale),
    languages: {
      ru: landingPath("ru"),
      en: landingPath("en"),
      uk: landingPath("ua"),
      sk: landingPath("sk"),
      "x-default": landingPath("ru"),
    },
  },
});
