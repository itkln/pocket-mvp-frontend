"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Phone,
  RefreshCw,
  ShoppingBag,
  UserRoundX,
  Armchair,
  X,
} from "lucide-react";
import {
  cancelBooking,
  getBookingDay,
  markBookingNoShow,
  type BookingDay,
  type DayBooking,
} from "../../lib/bookings-api";
import { seatReservation } from "../../lib/floor-api";
import { useConfirm } from "./confirm-dialog";
import { useLocalizedError } from "./error-message";
import { localeTags, useI18n } from "./i18n";
import { reservationStatusLabels } from "./reservation-status";
import { Button, EmptyIllustration, IconButton, PageHeader, money } from "./ui";

// Dates travel as the venue's local YYYY-MM-DD; shifting them in UTC keeps the day exact.
const shiftDate = (date: string, days: number) => {
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + days);
  return value.toISOString().slice(0, 10);
};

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

  const show = useCallback((next: BookingDay) => {
    setDay(next);
    setDate(next.date);
    setFailed(false);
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
  const dayLabel = (value: string) => {
    if (value === today) return t("Сегодня");
    if (today && value === shiftDate(today, 1)) return t("Завтра");
    if (today && value === shiftDate(today, -1)) return t("Вчера");
    return new Date(`${value}T12:00:00Z`).toLocaleDateString(localeTags[locale], {
      weekday: "short",
      day: "numeric",
      month: "long",
      timeZone: "UTC",
    });
  };

  const bookings = day?.bookings ?? [];
  const expected = bookings.filter((booking) => booking.status === "confirmed");
  const guests = expected.reduce((sum, booking) => sum + booking.guest_count, 0);
  const withPreorder = expected.filter((booking) => booking.preorder).length;
  const now = day ? new Date(day.now).getTime() : 0;

  return (
    <div className="vendor-bookings">
      <PageHeader
        title={t("Брони")}
        subtitle={venueName}
        actions={
          <Button kind="secondary" icon={RefreshCw} onClick={() => void load(date)}>
            {t("Обновить")}
          </Button>
        }
      />
      <div className="bookings-toolbar">
        <div className="bookings-day" role="group" aria-label={t("День")}>
          <IconButton
            icon={ChevronLeft}
            label={t("Предыдущий день")}
            onClick={() => date && void load(shiftDate(date, -1))}
          />
          <label className="bookings-date">
            <CalendarDays size={18} aria-hidden="true" />
            <span>{date ? dayLabel(date) : "…"}</span>
            <input
              type="date"
              value={date}
              aria-label={t("Выбрать дату")}
              onChange={(event) => event.target.value && void load(event.target.value)}
            />
          </label>
          <IconButton
            icon={ChevronRight}
            label={t("Следующий день")}
            onClick={() => date && void load(shiftDate(date, 1))}
          />
          {today && date !== today && (
            <Button kind="quiet" onClick={() => void load(today)}>
              {t("Сегодня")}
            </Button>
          )}
        </div>
        {day && (
          <p className="bookings-summary">
            <span>{t("Ожидаем: {count}", { count: expected.length })}</span>
            <span>{t("Гостей: {count}", { count: guests })}</span>
            <span>{t("С предзаказом: {count}", { count: withPreorder })}</span>
          </p>
        )}
      </div>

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
      {bookings.length > 0 && (
        <ul className="bookings-list">
          {bookings.map((booking) => {
            const active = booking.status === "confirmed";
            const started = new Date(booking.starts_at).getTime() <= now;
            const late = active && started;
            const busy = busyID === booking.id;
            return (
              <li key={booking.id} className={`booking-card status-${booking.status}`}>
                <div className="booking-card-time">
                  <time dateTime={booking.starts_at}>{time(booking.starts_at)}</time>
                  <small>{time(booking.ends_at)}</small>
                </div>
                <div className="booking-card-body">
                  <header>
                    <strong>{booking.guest_name}</strong>
                    <span className={`booking-card-status ${late ? "late" : ""}`}>
                      {late ? t("Опаздывают") : t(reservationStatusLabels[booking.status])}
                    </span>
                  </header>
                  <p className="booking-card-meta">
                    <span>{t("Стол {table}", { table: booking.table_identifier })}</span>
                    <span>{t("Гостей: {count}", { count: booking.guest_count })}</span>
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
                  {active && (
                    <div className="booking-card-actions">
                      {date === today && (
                        <Button
                          icon={Armchair}
                          disabled={busy}
                          onClick={() => void act(booking, "seat")}
                        >
                          {t("Посадить")}
                        </Button>
                      )}
                      {started && (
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
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
