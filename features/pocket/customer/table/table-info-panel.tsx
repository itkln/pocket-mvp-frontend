"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { ChevronRight, Clock3, Copy, Mail, MapPin, Navigation, Phone, X } from "lucide-react";
import { openingDayNames, openingDays, type OpeningDay } from "../../../../lib/opening-hours";
import type { PublicVenue } from "../../../../lib/public-catalog-api";
import { useI18n } from "../../i18n";
import { VenueLogo } from "../../venue-logo";

const weekdays: Record<string, OpeningDay> = {
  Mon: "mon",
  Tue: "tue",
  Wed: "wed",
  Thu: "thu",
  Fri: "fri",
  Sat: "sat",
  Sun: "sun",
};

// Today and the time now in the venue's time zone (the browser's when it is unknown).
const venueNow = (timeZone?: string) => {
  const format = (zone?: string) =>
    new Intl.DateTimeFormat("en-GB", {
      timeZone: zone,
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date());
  let parts;
  try {
    parts = format(timeZone);
  } catch {
    parts = format();
  }
  const part = (type: string) => parts.find((entry) => entry.type === type)?.value ?? "";
  return { day: weekdays[part("weekday")] ?? "mon", time: `${part("hour")}:${part("minute")}` };
};

// The venue's information from the table home (design «Информация»): the venue with whether it
// is open now, the address with a route and copy, the week's hours with today marked and the
// contacts. A side panel on computers, a bottom sheet on phones.
export function TableInfoPanel({
  venue,
  triggerRef,
  onClose,
}: {
  venue: PublicVenue;
  // The tile that opened the panel: focus goes back to it on close.
  triggerRef: RefObject<HTMLElement | null>;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const closeRef = useRef<HTMLButtonElement>(null);
  const [copied, setCopied] = useState(false);
  const [now] = useState(() => venueNow(venue.timezone));
  const close = () => {
    onClose();
    triggerRef.current?.focus();
  };
  const closeLatest = useRef(close);
  useEffect(() => {
    closeLatest.current = close;
  });
  useEffect(() => {
    closeRef.current?.focus({ preventScroll: true });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeLatest.current();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const today = venue.opening_hours?.[now.day];
  const status = !venue.opening_hours
    ? null
    : today && now.time >= today.open && now.time < today.close
      ? { open: true, text: t("Открыто до {time}", { time: today.close }) }
      : today && now.time < today.open
        ? { open: false, text: t("Откроется в {time}", { time: today.open }) }
        : { open: false, text: t("Закрыто") };
  const address = [venue.address, venue.city].filter(Boolean).join(", ");
  const route = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;

  return (
    <div
      className="table-info-overlay"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <section
        className="table-info-panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="table-info-title"
      >
        <div className="table-info-handle" aria-hidden="true" />
        <header>
          <h2 id="table-info-title">{t("Информация")}</h2>
          <button ref={closeRef} type="button" aria-label={t("Закрыть")} onClick={close}>
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div className="table-info-body">
          <div className="table-info-venue">
            <VenueLogo venueID={venue.id} name={venue.name} imageURL={venue.logo_url} />
            <div>
              <b>{venue.name}</b>
              {venue.cuisine_type && <span>{t(venue.cuisine_type)}</span>}
            </div>
            {status && (
              <span className={`table-info-status ${status.open ? "open" : ""}`}>
                {status.text}
              </span>
            )}
          </div>

          <section className="table-info-card table-info-address" aria-label={t("Адрес")}>
            <div>
              <p>
                <MapPin size={20} aria-hidden="true" />
                <span>
                  <b>{venue.address}</b>
                  {venue.city && <small>{venue.city}</small>}
                </span>
              </p>
              <div className="table-info-actions">
                <a className="primary" href={route} target="_blank" rel="noopener noreferrer">
                  <Navigation size={18} aria-hidden="true" />
                  {t("Маршрут")}
                </a>
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard
                      ?.writeText(address)
                      .then(() => setCopied(true))
                      .catch(() => undefined);
                  }}
                >
                  <Copy size={18} aria-hidden="true" />
                  {t(copied ? "Скопировано" : "Копировать")}
                </button>
              </div>
            </div>
          </section>

          {venue.opening_hours && (
            <section
              className="table-info-card table-info-hours"
              aria-labelledby="table-info-hours"
            >
              <h3 id="table-info-hours">
                <Clock3 size={20} aria-hidden="true" />
                {t("Часы работы")}
              </h3>
              <dl>
                {openingDays.map((day) => {
                  const hours = venue.opening_hours?.[day];
                  return (
                    <div key={day} className={day === now.day ? "today" : ""}>
                      <dt>
                        {t(openingDayNames[day])}
                        {day === now.day && ` · ${t("сегодня")}`}
                      </dt>
                      <dd>{hours ? `${hours.open} – ${hours.close}` : t("Выходной")}</dd>
                    </div>
                  );
                })}
              </dl>
            </section>
          )}

          {(venue.phone || venue.email) && (
            <section className="table-info-card table-info-contacts" aria-label={t("Контакты")}>
              {venue.phone && (
                <a href={`tel:${venue.phone.replace(/[^\d+]/g, "")}`}>
                  <span className="table-info-icon">
                    <Phone size={20} aria-hidden="true" />
                  </span>
                  <span>
                    <small>{t("Телефон")}</small>
                    <b>{venue.phone}</b>
                  </span>
                  <ChevronRight size={18} aria-hidden="true" />
                </a>
              )}
              {venue.email && (
                <a href={`mailto:${venue.email}`}>
                  <span className="table-info-icon">
                    <Mail size={20} aria-hidden="true" />
                  </span>
                  <span>
                    <small>{t("Эл. почта")}</small>
                    <b>{venue.email}</b>
                  </span>
                  <ChevronRight size={18} aria-hidden="true" />
                </a>
              )}
            </section>
          )}
        </div>
      </section>
    </div>
  );
}
