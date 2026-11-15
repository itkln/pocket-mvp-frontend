import type { Locale } from "../locales";

// Round country flag for a Dish interface language (inline SVG, no network).
export function LocaleFlag({ locale, size = 20 }: { locale: Locale; size?: number }) {
  return (
    <span
      className="dish-locale-flag"
      style={{ width: size, height: size }}
      aria-hidden="true"
      data-locale={locale}
    >
      <svg viewBox="0 0 30 30" width={size} height={size} preserveAspectRatio="xMidYMid slice">
        {locale === "ru" && (
          <>
            <rect width="30" height="10" fill="#fff" />
            <rect y="10" width="30" height="10" fill="#0039a6" />
            <rect y="20" width="30" height="10" fill="#d52b1e" />
          </>
        )}
        {locale === "ua" && (
          <>
            <rect width="30" height="15" fill="#0057b7" />
            <rect y="15" width="30" height="15" fill="#ffd700" />
          </>
        )}
        {locale === "sk" && (
          <>
            <rect width="30" height="10" fill="#fff" />
            <rect y="10" width="30" height="10" fill="#0b4ea2" />
            <rect y="20" width="30" height="10" fill="#ee1c25" />
            <path
              d="M7 7.5h9v8.5c0 3.4-2.3 5.4-4.5 6.5C9.3 21.4 7 19.4 7 16z"
              fill="#ee1c25"
              stroke="#fff"
            />
            <path d="M11.5 10v9M9 12.5h5M9.6 15h3.8" stroke="#fff" strokeWidth="1.1" />
            <path d="M8.6 19.6c1-1.3 4.8-1.3 5.8 0l-2.9 2.4z" fill="#0b4ea2" />
          </>
        )}
        {locale === "en" && (
          <>
            <rect width="30" height="30" fill="#012169" />
            <path d="M-4 0 34 30M34 0-4 30" stroke="#fff" strokeWidth="6" />
            <path d="M-4 0 34 30M34 0-4 30" stroke="#c8102e" strokeWidth="2" />
            <path d="M15 0v30M0 15h30" stroke="#fff" strokeWidth="10" />
            <path d="M15 0v30M0 15h30" stroke="#c8102e" strokeWidth="6" />
          </>
        )}
      </svg>
    </span>
  );
}
