"use client";

import { useEffect, useRef } from "react";
import { CalendarDays, Search, X } from "lucide-react";
import { useI18n } from "../../i18n";

// Mobile menu search bar: it replaces the toolbar while the menu below filters in place.
export function VenueMobileSearch({
  query,
  onQueryChange,
  onCancel,
  bookingUnavailable,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  onCancel: () => void;
  bookingUnavailable: boolean;
}) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <div className="venue-mobile-search" role="search" aria-label={t("Поиск по меню")}>
      <div className="venue-mobile-search-bar">
        <Search size={20} aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(event) => onQueryChange(event.target.value)}
          placeholder={t("Поиск по меню")}
          aria-label={t("Поиск по меню")}
        />
        {query && (
          <button
            type="button"
            className="venue-search-clear"
            aria-label={t("Очистить поиск")}
            onClick={() => {
              onQueryChange("");
              inputRef.current?.focus();
            }}
          >
            <X size={18} />
          </button>
        )}
        <button type="button" className="venue-search-cancel" onClick={onCancel}>
          {t("Отменить")}
        </button>
      </div>
      {bookingUnavailable && (
        <div className="venue-mobile-booking-status" role="status">
          <span>
            <CalendarDays size={16} />
            {t("Бронирование пока недоступно")}
          </span>
        </div>
      )}
    </div>
  );
}
