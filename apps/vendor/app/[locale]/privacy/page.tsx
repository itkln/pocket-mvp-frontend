import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isLocale } from "@pocket/features/pocket/locales";
import { landingFontClass } from "../../landing-fonts";
import { privacyCopy, privacyIsDraft, privacyPath } from "../../privacy-copy";
import { Privacy } from "../../privacy";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return {
    title: `${privacyCopy[locale].title} — Pocket`,
    alternates: { canonical: privacyPath(locale) },
    robots: privacyIsDraft ? { index: false } : undefined,
  };
}

export default async function PrivacyPage({ params }: Params) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <div className={landingFontClass}>
      <Privacy locale={locale} />
    </div>
  );
}
