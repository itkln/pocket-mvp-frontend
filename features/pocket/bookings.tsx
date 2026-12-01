"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Armchair,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Phone,
  RefreshCw,
  ShoppingBag,
  UserRoundX,
  X,
} from "lucide-react";
import {
  cancelBooking,
  getBookingDay,
  markBookingNoShow,
  type BookingDay,
  type BookingStatus,
  type DayBooking,
} from "../../lib/bookings-api";
import { seatReservation } from "../../lib/floor-api";
import { useConfirm } from "./confirm-dialog";
import { useLocalizedError } from "./error-message";
import { localeTags, useI18n } from "./i18n";
import { reservationStatusLabels } from "./reservation-status";
import { durationLabel, minutesBetween } from "./floor/live-side";
import { Button, EmptyIllustration, IconButton, PageHeader, money } from "./ui";

// Dates travel as the venue's local YYYY-MM-DD; shifting them in UTC keeps the day exact.
const shiftDate = (date: string, days: number) => {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
};

// Picks the Russian plural form (one, few, many); the other languages carry their own wording
// in each of the three rows.
const plural = (count: number, forms: [string, string, string]) => {
  const tens = count % 10;
  const hundreds = count % 100;
  if (tens === 1 && hundreds !== 11) return forms[0];
  if (tens >= 2 && tens <= 4 && (hundreds < 12 || hundreds > 14)) return forms[1];
  return forms[2];
};

const finished: BookingStatus[] = ["completed", "cancelled", "no_show"];
const stripDays = (center: string) =>
  Array.from({ length: 7 }, (_, index) => shiftDate(center, index - 3));

// The staff's bookings of one day (V-18): who is expected, what they preordered, and the
// actions at the door — seat the party, mark it absent, cancel the booking.
export function BookingsScreen({
  venueID,
  venueName,
  notify,
}: {
  venueID: string;
  venueName: string;
  notify: (message: string) => void;
}) {
  const { t, locale } = useI18n();
  const errorMessage = useLocalizedError();
  const { confirm } = useConfirm();
  const [day, setDay] = useState<BookingDay | null>(null);
  // Empty until the first answer: the server picks today in the venue's time zone.
  const [date, setDate] = useState("");
  const [today, setToday] = useState("");
  const [failed, setFailed] = useState(false);
  const [busyID, setBusyID] = useState("");
  // The day strip stays put while the chosen day is on it, and every answer refreshes the counts
  // of the days it brings.
  const [anchor, setAnchor] = useState("");
  const [counts, setCounts] = useState<Record<string, number>>({});

  const show = useCallback((next: BookingDay) => {
    setDay(next);
    setDate(next.date);
    setFailed(false);
    setAnchor((current) =>
      current && stripDays(current).includes(next.date) ? current : next.date,
    );
    setCounts((current) => ({
      ...current,
      ...Object.fromEntries((next.week ?? []).map((entry) => [entry.date, entry.count])),
    }));
  }, []);
  const load = useCallback(
    (target: string) => getBookingDay(venueID, target).then(show, () => setFailed(true)),
    [venueID, show],
  );

  // The first request asks the server for today in the venue's time zone.
  useEffect(() => {
    let active = true;
    getBookingDay(venueID).then(
      (next) => {
        if (!active) return;
        show(next);
        setToday(next.date);
      },
      () => active && setFailed(true),
    );
    return () => {
      active = false;
    };
  }, [venueID, show]);

  const act = async (booking: DayBooking, action: "seat" | "no_show" | "cancel") => {
    if (action === "cancel") {
      const accepted = await confirm({
        title: t("Отменить бронь?"),
        description: booking.preorder
          ? t("Бронь {name} и её предзаказ будут отменены. Гостю место больше не держим.", {
              name: booking.guest_name,
            })
          : t("Бронь {name} будет отменена. Гостю место больше не держим.", {
              name: booking.guest_name,
            }),
        confirmLabel: t("Отменить бронь"),
        cancelLabel: t("Оставить"),
      });
      if (!accepted) return;
    }
    setBusyID(booking.id);
    try {
      if (action === "seat") {
        await seatReservation(venueID, booking.id);
        await load(date);
        notify(
          t("Гости {name} за столом {table}", {
            name: booking.guest_name,
            table: booking.table_identifier,
          }),
        );
      } else {
        show(
          action === "cancel"
            ? await cancelBooking(venueID, booking.id)
            : await markBookingNoShow(venueID, booking.id),
        );
        notify(action === "cancel" ? t("Бронь отменена") : t("Отмечено: гости не пришли"));
      }
    } catch (error) {
      notify(errorMessage(error));
    } finally {
      setBusyID("");
    }
  };

  const timeZone = day?.timezone;
  const time = (value: string) =>
    new Date(value).toLocaleTimeString(localeTags[locale], {
      hour: "2-digit",
      minute: "2-digit",
      timeZone,
    });
  const calendar = (value: string, options: Intl.DateTimeFormatOptions) =>
    new Date(`${value}T12:00:00Z`).toLocaleDateString(localeTags[locale], {
      ...options,
      timeZone: "UTC",
    });
  const relative = (value: string) => {
    if (!today) return "";
    if (value === today) return t("Сегодня");
    if (value === shiftDate(today, 1)) return t("Завтра");
    if (value === shiftDate(today, -1)) return t("Вчера");
    return "";
  };
  const dayTitle = (value: string) => {
    const near = relative(value);
    const long = calendar(value, { day: "numeric", month: "long" });
    return near ? `${near.toLocaleLowerCase(localeTags[locale])}, ${long}` : long;
  };
  const countLabel = (count: number) =>
    t(plural(count, ["{count} бронь", "{count} брони", "{count} броней"]), { count });

  const bookings = day?.bookings ?? [];
  const now = day ? new Date(day.now).getTime() : 0;
  const isToday = Boolean(date) && date === today;
  const rows = bookings.map((booking) => {
    const starts = new Date(booking.starts_at).getTime();
    const active = booking.status === "confirmed";
    const late = active && starts <= now;
    return { booking, starts, active, late };
  });
  const expected = rows.filter((row) => row.active);
  const lateCount = expected.filter((row) => row.late).length;
  const seated = rows.filter((row) => row.booking.status === "seated");
  const withPreorder = expected.filter((row) => row.booking.preorder);
  const sum = (list: typeof rows) =>
    list.reduce((total, row) => total + row.booking.guest_count, 0);
  const stats = [
    {
      label: t("Ожидаем"),
      value: expected.length,
      caption: lateCount ? t("Опаздывают: {count}", { count: lateCount }) : t("Все вовремя"),
      tone: lateCount ? "late" : "",
    },
    { label: t("Гостей"), value: sum(expected), caption: t("По ожидаемым броням"), tone: "" },
    {
      label: t("С предзаказом"),
      value: withPreorder.length,
      caption: withPreorder.length
        ? withPreorder.map((row) => `№${row.booking.preorder?.order_number}`).join(", ")
        : t("Нет предзаказов"),
      tone: "",
    },
    {
      label: t("В заведении"),
      value: seated.length,
      caption: t("Гостей за столами: {count}", { count: sum(seated) }),
      tone: "seated",
    },
  ];
  // Late guests first: they are the ones the door is waiting for.
  const groups = [
    {
      key: "expected",
      title: t("Ожидаем"),
      rows: [...expected].sort((a, b) => Number(b.late) - Number(a.late)),
    },
    { key: "seated", title: t("В заведении"), rows: seated },
    {
      key: "finished",
      title: t("Завершённые и отменённые"),
      rows: rows.filter((row) => finished.includes(row.booking.status)),
    },
  ].filter((group) => group.rows.length);
  const strip = anchor ? stripDays(anchor) : [];

  return (
    <div className="vendor-bookings">
      <PageHeader
        title={t("Брони")}
        subtitle={date ? `${venueName} · ${dayTitle(date)}` : venueName}
        actions={
          <Button kind="secondary" icon={RefreshCw} onClick={() => date && void load(date)}>
            {t("Обновить")}
          </Button>
        }
      />
      <div className="bookings-strip" role="group" aria-label={t("День")}>
        <IconButton
          icon={ChevronLeft}
          label={t("Предыдущий день")}
          onClick={() => date && void load(shiftDate(date, -1))}
        />
        <div className="bookings-strip-days">
          {strip.map((value) => {
            const count = counts[value];
            const near = value === today ? t("Сегодня") : "";
            return (
              <button
                type="button"
                key={value}
                className={value === date ? "on" : ""}
                aria-pressed={value === date}
                aria-label={`${near || calendar(value, { weekday: "long" })}, ${calendar(value, {
                  day: "numeric",
                  month: "long",
                })}`}
                onClick={() => value !== date && void load(value)}
              >
                {/* A phone has no room for "Today": it keeps the weekday, coloured. */}
                <span>
                  {near && <em>{near}</em>}
                  <i className={near ? "today" : ""}>{calendar(value, { weekday: "short" })}</i>
                </span>
                <b>{calendar(value, { day: "numeric" })}</b>
                <small>{count ? countLabel(count) : "—"}</small>
              </button>
            );
          })}
        </div>
        <IconButton
          icon={ChevronRight}
          label={t("Следующий день")}
          onClick={() => date && void load(shiftDate(date, 1))}
        />
        <span className="bookings-strip-divider" aria-hidden="true" />
        {today && !strip.includes(today) && (
          <Button kind="quiet" onClick={() => void load(today)}>
            {t("Сегодня")}
          </Button>
        )}
        <label className="bookings-date">
          <CalendarDays size={18} aria-hidden="true" />
          <span>{t("Дата")}</span>
          <input
            type="date"
            value={date}
            aria-label={t("Выбрать дату")}
            // The field is invisible, and browsers open the calendar only from its own icon,
            // so a click anywhere on the button opens it explicitly.
            onClick={(event) => {
              try {
                event.currentTarget.showPicker?.();
              } catch {
                // Not allowed here (e.g. in a cross-origin frame): the field still takes focus.
              }
            }}
            onChange={(event) => event.target.value && void load(event.target.value)}
          />
        </label>
      </div>

      {day && (
        <div className="bookings-stats">
          {stats.map((stat) => (
            <div key={stat.label} className={`bookings-stat ${stat.tone}`}>
              <span>{stat.label}</span>
              <strong>{stat.value}</strong>
              <small>{stat.caption}</small>
            </div>
          ))}
        </div>
      )}

      {failed && !day && (
        <p className="bookings-error" role="alert">
          {t("Не удалось загрузить брони")}
        </p>
      )}
      {day && bookings.length === 0 && (
        <EmptyIllustration
          icon={CalendarDays}
          title={t("Броней нет")}
          text={t("На этот день гости ещё не бронировали столы.")}
        />
      )}
      {groups.map((group) => (
        <section key={group.key} className={`bookings-group ${group.key}`}>
          <header>
            <i aria-hidden="true" />
            <h2>{group.title}</h2>
            <span>{group.rows.length}</span>
            {group.key === "expected" && isToday && day && (
              <small>{t("Сейчас {time}", { time: time(day.now) })}</small>
            )}
          </header>
          <ul className="bookings-list">
            {group.rows.map(({ booking, starts, active, late }) => {
              const busy = busyID === booking.id;
              const items = booking.preorder?.items.length ?? 0;
              return (
                <li
                  key={booking.id}
                  className={`booking-card status-${booking.status} ${late ? "late" : ""}`}
                >
                  <div className="booking-card-time">
                    <time dateTime={booking.starts_at}>{time(booking.starts_at)}</time>
                    <small>{t("до {time}", { time: time(booking.ends_at) })}</small>
                  </div>
                  <div className="booking-card-body">
                    <header>
                      <strong>{booking.guest_name}</strong>
                      <span className="booking-card-status">
                        {late
                          ? t("Опаздывают · {time}", {
                              time: durationLabel(t, minutesBetween(starts, now)),
                            })
                          : t(reservationStatusLabels[booking.status])}
                      </span>
                    </header>
                    <p className="booking-card-meta">
                      <span className="chip">
                        <Armchair size={15} aria-hidden="true" />
                        {t("Стол {table}", { table: booking.table_identifier })}
                      </span>
                      <span className="chip">
                        {t("Гостей: {count}", { count: booking.guest_count })}
                      </span>
                      <span>#{booking.code}</span>
                      {booking.guest_phone && (
                        <a href={`tel:${booking.guest_phone}`}>
                          <Phone size={14} aria-hidden="true" />
                          {booking.guest_phone}
                        </a>
                      )}
                    </p>
                    {booking.notes && <p className="booking-card-notes">{booking.notes}</p>}
                    {booking.preorder && day && (
                      <div className="booking-card-preorder">
                        <span className="booking-card-preorder-title">
                          <ShoppingBag size={16} aria-hidden="true" />
                          {t("Предзаказ №{number}", { number: booking.preorder.order_number })}
                          <small>
                            ·{" "}
                            {t(
                              plural(items, [
                                "{count} позиция",
                                "{count} позиции",
                                "{count} позиций",
                              ]),
                              {
                                count: items,
                              },
                            )}
                          </small>
                          <em>{money(booking.preorder.total_minor / 100, day.currency)}</em>
                        </span>
                        <ul>
                          {booking.preorder.items.map((item, index) => (
                            <li key={`${item.name}-${index}`}>
                              <span>{item.quantity} ×</span> {item.name}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                  {active && (
                    <div className="booking-card-actions">
                      {isToday && (
                        <Button
                          icon={Armchair}
                          disabled={busy}
                          onClick={() => void act(booking, "seat")}
                        >
                          {t("Посадить")}
                        </Button>
                      )}
                      {late && (
                        <Button
                          kind="secondary"
                          icon={UserRoundX}
                          disabled={busy}
                          onClick={() => void act(booking, "no_show")}
                        >
                          {t("Не пришли")}
                        </Button>
                      )}
                      <Button
                        kind="quiet"
                        icon={X}
                        disabled={busy}
                        onClick={() => void act(booking, "cancel")}
                      >
                        {t("Отменить")}
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
