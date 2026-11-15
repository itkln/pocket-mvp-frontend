"use client";

import { useContext, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft, Check, X } from "lucide-react";
import { localeOptions, useI18n } from "../i18n";
import { LocaleFlag } from "./locale-flag";
import { replacePathLocale, type Locale } from "../locales";
import { dishAuthPath } from "../../../lib/dish-auth-navigation";
import type { AuthUser } from "../../../lib/auth-api";
import { DishNavigationContext } from "./dish-navigation";
import { DishAccountMenu } from "./dish-account-menu";

// English names under the native ones on the language page (none for English itself).
const englishNames: Partial<Record<Locale, string>> = {
  ru: "Russian",
  ua: "Ukrainian",
  sk: "Slovak",
};

export function VenueMenuSettings({
  user,
  onClose,
  onOpenHistory,
  initialPage = "menu",
}: {
  initialPage?: "menu" | "language";
  user: AuthUser | null;
  onClose: () => void;
  onOpenHistory?: () => void;
}) {
  const { locale, setLocale, t } = useI18n();
  const router = useRouter();
  const dishNavigation = useContext(DishNavigationContext);
  const pathname = usePathname();
  const [page, setPage] = useState<"menu" | "language">(initialPage);
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    dialog?.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog?.close();
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, [onClose]);
  const selectLanguage = (value: Locale) => {
    setLocale(value);
    router.replace(
      `${replacePathLocale(pathname, value)}${window.location.search}${window.location.hash}`,
      { scroll: false },
    );
    onClose();
  };
  const openAccount = () => {
    onClose();
    router.push(
      user
        ? `${dishNavigation?.basePath ?? `/${locale}`}/profile`
        : dishAuthPath(
            locale,
            "login",
            `${pathname}${window.location.search}${window.location.hash}`,
          ),
    );
  };
  const openAccountSection = (target: string) => {
    const destination = `${dishNavigation?.basePath ?? `/${locale}`}/${target}`;
    onClose();
    router.push(user ? destination : dishAuthPath(locale, "login", destination));
  };
  return (
    <dialog
      ref={dialogRef}
      className="dish-mobile-menu-dialog venue-menu-settings"
      aria-label={t("Настройки меню")}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
    >
      <div className="dish-mobile-menu-shell">
        {page === "menu" ? (
          <div className="dish-mobile-menu-heading dish-account-sheet-heading">
            <h2>{t("Аккаунт")}</h2>
            <button
              type="button"
              className="dish-account-sheet-close"
              aria-label={t("Закрыть")}
              onClick={onClose}
            >
              <X size={22} />
            </button>
          </div>
        ) : (
          <div className="dish-mobile-menu-heading dish-account-subpage-heading">
            <button
              type="button"
              className="dish-back-button"
              aria-label={t("Назад")}
              onClick={() => (initialPage === "language" ? onClose() : setPage("menu"))}
            >
              <ArrowLeft size={22} />
            </button>
            <h2>{t("Язык интерфейса")}</h2>
            <span aria-hidden="true" />
          </div>
        )}
        {page === "menu" ? (
          <DishAccountMenu
            onOpenLanguage={() => setPage("language")}
            onOpenHistory={
              onOpenHistory
                ? () => {
                    onClose();
                    onOpenHistory();
                  }
                : undefined
            }
            user={user}
            onNavigate={openAccountSection}
            onLogin={openAccount}
            onLogout={
              dishNavigation?.onLogout
                ? () => {
                    onClose();
                    dishNavigation.onLogout?.();
                  }
                : undefined
            }
          />
        ) : (
          <div className="dish-mobile-menu-content dish-mobile-menu-subpage">
            <section
              className="dish-mobile-menu-card dish-mobile-selection-card dish-language-card"
              aria-label={t("Язык интерфейса")}
            >
              <div className="dish-mobile-selection-options">
                {localeOptions.map((option) => (
                  <button
                    type="button"
                    key={option.value}
                    lang={option.value === "ua" ? "uk" : option.value}
                    aria-pressed={locale === option.value}
                    onClick={() => selectLanguage(option.value)}
                  >
                    <LocaleFlag locale={option.value} size={32} />
                    <span className="dish-language-copy">
                      <span>{option.label}</span>
                      {englishNames[option.value] && (
                        <small lang="en">{englishNames[option.value]}</small>
                      )}
                    </span>
                    {locale === option.value && <Check size={20} aria-hidden="true" />}
                  </button>
                ))}
              </div>
            </section>
          </div>
        )}
      </div>
    </dialog>
  );
}
