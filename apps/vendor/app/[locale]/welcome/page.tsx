import { notFound, redirect } from "next/navigation";
import { isLocale } from "@pocket/features/pocket/locales";
import Landing from "../../landing";
import { landingFontClass } from "../../landing-fonts";
import { landingMetadata } from "../../landing-meta";

type Params = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Params) {
  const { locale } = await params;
  return isLocale(locale) ? landingMetadata(locale) : {};
}

// Localized landing: /en/welcome, /ua/welcome, /sk/welcome. Russian lives at "/".
export default async function LocalizedLanding({ params }: Params) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  if (locale === "ru") redirect("/");
  return (
    <div className={landingFontClass}>
      <Landing locale={locale} />
    </div>
  );
}
