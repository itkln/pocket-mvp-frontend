"use client";

import { Fragment } from "react";
import Link from "next/link";
import { localeOptions } from "@pocket/features/pocket/i18n";
import type { Locale } from "@pocket/features/pocket/locales";
import { landingPath } from "./landing-copy";
import {
  privacyCopy,
  privacyDetails,
  privacyIsDraft,
  privacyPath,
  type PrivacyDetail,
} from "./privacy-copy";
import s from "./privacy.module.css";

const language = (locale: Locale) => (locale === "ua" ? "uk" : locale);

// What the landing form does with the visitor's data.
export function Privacy({ locale }: { locale: Locale }) {
  const copy = privacyCopy[locale];
  // "{company}" becomes the detail itself, or a marked gap while it is not filled in.
  const filled = (text: string) =>
    text.split(/\{(\w+)\}/).map((part, i) => {
      if (i % 2 === 0) return <Fragment key={i}>{part}</Fragment>;
      const detail = part as PrivacyDetail;
      return privacyDetails[detail] ? (
        <Fragment key={i}>{privacyDetails[detail]}</Fragment>
      ) : (
        <mark key={i}>[{copy.missing[detail]}]</mark>
      );
    });
  return (
    <div className={s.page} lang={language(locale)}>
      <header className={s.header}>
        <Link href={landingPath(locale)} aria-label={copy.back}>
          <img src="/logo.svg" width="30" height="30" alt="" />
          Pocket
        </Link>
        <nav>
          {localeOptions.map((option) => (
            <Link
              key={option.value}
              href={privacyPath(option.value)}
              hrefLang={language(option.value)}
              aria-label={option.label}
              aria-current={option.value === locale ? "page" : undefined}
            >
              {option.short}
            </Link>
          ))}
        </nav>
      </header>
      <main>
        <h1>{copy.title}</h1>
        {privacyIsDraft && <p className={s.draft}>{copy.draft}</p>}
        <p>{copy.intro}</p>
        {copy.sections.map((section) => (
          <section key={section.title}>
            <h2>{section.title}</h2>
            {section.text.map((text) => (
              <p key={text}>{filled(text)}</p>
            ))}
          </section>
        ))}
      </main>
    </div>
  );
}
