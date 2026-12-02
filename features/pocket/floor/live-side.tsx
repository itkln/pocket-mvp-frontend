"use client";

import { useEffect, useState, type ReactNode } from "react";
import {
  Armchair,
  CalendarCheck,
  CalendarClock,
  ChevronDown,
  LogOut,
  Minus,
  Plus,
  ReceiptText,
  UsersRound,
} from "lucide-react";
import type { LiveBooking, LiveFloor, LiveTable } from "../../../lib/floor-api";
import { listOpenBills, type OpenTableBill } from "../../../lib/owner-api";
import { useI18n } from "../i18n";
import { money } from "../ui";
import type { FloorTable } from "./floor-model";

type Translate = ReturnType<typeof useI18n>["t"];

export const minutesBetween = (from: number, to: number) =>
  Math.max(0, Math.floor((to - from) / 60_000));

export const durationLabel = (t: Translate, minutes: number) =>
  minutes < 60
    ? t("{count} мин", { count: minutes })
    : t("{hours} ч {minutes} мин", { hours: Math.floor(minutes / 60), minutes: minutes % 60 });

export const stateLabel = (state: LiveTable["state"]) =>
  state === "occupied" ? "Занят" : state === "reserved" ? "Бронь" : "Свободен";

// A tab of the side panel: what scrolls, and the main action pinned under it.
export function PanelPane({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="floor-pane">
      <div className="floor-pane-body">{children}</div>
      {footer && <div className="floor-pane-foot">{footer}</div>}
    </div>
  );
}

type BookingTone = "late" | "soon" | "later";
const groups: Array<{ tone: BookingTone; title: string }> = [
  { tone: "late", title: "Опаздывают" },
  { tone: "soon", title: "В ближайшие 30 мин" },
  { tone: "later", title: "Позже сегодня" },
];

// Today's bookings that have not arrived yet, in groups by how soon the guests come. The chair
// seats a booking at its own table; a click on the row (or a drag onto the plan) picks it to
// seat at another free table.
export function BookingList({
  floor,
  now,
  picked,
  busy,
  formatTime,
  onSeat,
  onPick,
}: {
  floor: LiveFloor | null;
  now: number;
  picked: string | null;
  busy: boolean;
  formatTime: (value: string) => string;
  onSeat: (booking: LiveBooking) => void;
  onPick: (bookingID: string | null) => void;
}) {
  const { t } = useI18n();
  // "Later today" starts folded: the rows that need attention come first.
  const [folded, setFolded] = useState<Record<BookingTone, boolean>>({
    late: false,
    soon: false,
    later: true,
  });
  if (!floor) {
    return (
      <PanelPane>
        <p className="floor-side-note">{t("Загружаем")}</p>
      </PanelPane>
    );
  }
  const rows = floor.bookings.map((booking) => {
    const starts = Date.parse(booking.starts_at);
    const tone: BookingTone =
      starts <= now ? "late" : minutesBetween(now, starts) <= 30 ? "soon" : "later";
    return { booking, starts, tone };
  });
  if (!rows.length) {
    return (
      <PanelPane>
        <div className="floor-side-empty">
          <span>
            <CalendarCheck size={22} />
          </span>
          <strong>{t("На сегодня броней больше нет")}</strong>
          <small>{t("Новые брони появятся здесь сразу.")}</small>
        </div>
      </PanelPane>
    );
  }
  return (
    <PanelPane>
      <section className="floor-bookings" aria-label={t("Ближайшие брони")}>
        <p className="floor-bookings-hint">
          <Armchair size={17} />
          <span>
            {t(
              "Кнопка посадит за стол из брони. Чтобы выбрать другой, нажмите на бронь или перетащите её на план.",
            )}
          </span>
        </p>
        {groups.map(({ tone, title }) => {
          const group = rows.filter((row) => row.tone === tone);
          if (!group.length) return null;
          const open = !folded[tone] || group.some((row) => row.booking.id === picked);
          return (
            <div className={`floor-booking-group ${tone}`} key={tone}>
              <button
                type="button"
                className="floor-booking-group-head"
                aria-expanded={open}
                onClick={() => setFolded((current) => ({ ...current, [tone]: open }))}
              >
                <i aria-hidden="true" />
                <h3>{t(title)}</h3>
                <b>{group.length}</b>
                <ChevronDown size={18} className={open ? "open" : ""} />
              </button>
              {!open && (
                <p className="floor-booking-peek">
                  {group
                    .map(
                      ({ booking }) =>
                        `${formatTime(booking.starts_at)} ${booking.guest_name.split(" ")[0]}`,
                    )
                    .join(" · ")}
                </p>
              )}
              {open && (
                <ul>
                  {group.map(({ booking, starts }) => {
                    const isPicked = picked === booking.id;
                    const sub =
                      tone === "late"
                        ? `+${durationLabel(t, minutesBetween(starts, now))}`
                        : tone === "soon"
                          ? durationLabel(t, minutesBetween(now, starts))
                          : "";
                    return (
                      <li
                        key={booking.id}
                        className={isPicked ? "picked" : ""}
                        draggable={!busy}
                        onDragStart={(event) => {
                          event.dataTransfer.setData("text/plain", booking.id);
                          event.dataTransfer.effectAllowed = "move";
                          onPick(booking.id);
                        }}
                        onDragEnd={() => onPick(null)}
                      >
                        <div className="floor-booking-row">
                          <button
                            type="button"
                            className="floor-booking-main"
                            aria-pressed={isPicked}
                            title={t("Выбрать другой стол")}
                            onClick={() => onPick(isPicked ? null : booking.id)}
                          >
                            <span className="floor-booking-time">
                              <b>{formatTime(booking.starts_at)}</b>
                              {sub && <small>{sub}</small>}
                            </span>
                            <span className="floor-booking-who">
                              <strong>{booking.guest_name}</strong>
                              <small>
                                {t("Гостей: {count}", { count: booking.guest_count })} ·{" "}
                                {t("Стол {number}", { number: booking.table_identifier })}
                                {booking.has_preorder ? ` · ${t("Предзаказ")}` : ""}
                              </small>
                            </span>
                          </button>
                          <button
                            type="button"
                            className="floor-booking-seat"
                            aria-label={t("Посадить за стол {table}", {
                              table: booking.table_identifier,
                            })}
                            title={t("Посадить за стол {table}", {
                              table: booking.table_identifier,
                            })}
                            disabled={busy}
                            onClick={() => onSeat(booking)}
                          >
                            <Armchair size={19} />
                          </button>
                        </div>
                        {booking.notes && <p className="floor-booking-note">{booking.notes}</p>}
                        {isPicked && (
                          <div className="floor-booking-picked">
                            <span>{t("Нажмите свободный стол на плане")}</span>
                            <button type="button" onClick={() => onPick(null)}>
                              {t("Отмена")}
                            </button>
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </section>
    </PanelPane>
  );
}

// What happens at the selected table, and what the staff can do with it right now. The header
// takes the colour of the table's state, as on the plan; the main action is pinned at the bottom.
export function LiveTableCard({
  venueID,
  table,
  floorName,
  live,
  booking,
  now,
  currency,
  busy,
  formatTime,
  onSeatBooking,
  onSeatWalkIn,
  onRelease,
  children,
}: {
  venueID?: string;
  table: FloorTable;
  floorName: string;
  live?: LiveTable;
  booking?: LiveBooking;
  now: number;
  currency: string;
  busy: boolean;
  formatTime: (value: string) => string;
  onSeatBooking: (booking: LiveBooking) => void;
  onSeatWalkIn: (guests: number, guestName: string) => void;
  onRelease: () => void;
  // Shown under the header: who serves the table.
  children?: ReactNode;
}) {
  const { t } = useI18n();
  const [guests, setGuests] = useState(Math.min(2, table.seats));
  const [guestName, setGuestName] = useState("");
  // The bill's lines open under its total on demand.
  const [billOpen, setBillOpen] = useState(false);
  const state = live?.state ?? "free";
  const party = live?.party;
  const bill = live?.bill;
  const formID = `floor-walk-in-${table.id}`;
  const footer = party ? (
    <button type="button" className="floor-release" disabled={busy} onClick={onRelease}>
      <LogOut size={18} />
      {t("Освободить стол")}
    </button>
  ) : state !== "occupied" ? (
    <button type="submit" form={formID} className="floor-primary" disabled={busy}>
      <Armchair size={18} />
      {t("Посадить гостей")}
    </button>
  ) : null;
  return (
    <PanelPane footer={footer}>
      <section className={`floor-table-card state-${state}`}>
        <header className="floor-table-hero">
          <span className="floor-table-badge" aria-hidden="true">
            {table.id}
          </span>
          <div>
            <h2>{t("Стол {number}", { number: table.id })}</h2>
            <p>
              {t(floorName)} · {t("Мест: {count}", { count: table.seats })}
            </p>
          </div>
          <span className={`floor-state state-${state}`}>{t(stateLabel(state))}</span>
        </header>
        {children}

        {party && (
          <dl className="floor-facts">
            <div>
              <dt>{t("Гости")}</dt>
              <dd>{t("{guests} из {seats}", { guests: party.guest_count, seats: table.seats })}</dd>
            </div>
            <div>
              <dt>{t("За столом")}</dt>
              <dd>
                {durationLabel(t, minutesBetween(Date.parse(party.seated_at), now))} ·{" "}
                {t("с {time}", { time: formatTime(party.seated_at) })}
              </dd>
            </div>
            <div>
              <dt>{party.walk_in ? t("Без брони") : t("Бронь")}</dt>
              <dd>
                {party.walk_in
                  ? party.guest_name || "—"
                  : [party.guest_name, `#${party.code}`].filter(Boolean).join(" · ")}
              </dd>
            </div>
          </dl>
        )}
        {bill && (
          <div className="floor-bill">
            <button
              type="button"
              className="floor-row floor-bill-toggle"
              aria-expanded={billOpen}
              aria-controls={`floor-bill-${table.id}`}
              onClick={() => setBillOpen((open) => !open)}
            >
              <span className="floor-row-icon">
                <ReceiptText size={17} />
              </span>
              <span className="floor-row-text">
                <small>{t("Счёт · с {time}", { time: formatTime(bill.opened_at) })}</small>
                <strong>{money(bill.total_minor / 100, currency)}</strong>
              </span>
              <ChevronDown size={18} aria-hidden="true" />
            </button>
            {billOpen && venueID && (
              <div id={`floor-bill-${table.id}`}>
                <BillLines
                  venueID={venueID}
                  billID={bill.id}
                  total={bill.total_minor}
                  currency={currency}
                />
              </div>
            )}
          </div>
        )}
        {!party && bill && (
          <p className="floor-side-note">
            {t("Гости заказали по QR-коду. Стол освободится, когда счёт будет оплачен.")}
          </p>
        )}

        {booking && (
          <div className="floor-next-booking">
            <CalendarClock size={17} />
            <span>
              <b>{t("Бронь в {time}", { time: formatTime(booking.starts_at) })}</b> ·{" "}
              {booking.guest_name}, {t("Гостей: {count}", { count: booking.guest_count })}
            </span>
            {state !== "occupied" && (
              <button type="button" disabled={busy} onClick={() => onSeatBooking(booking)}>
                {t("Гости пришли")}
              </button>
            )}
          </div>
        )}
        {state !== "occupied" && (
          <form
            id={formID}
            className="floor-walk-in"
            onSubmit={(event) => {
              event.preventDefault();
              onSeatWalkIn(guests, guestName);
            }}
          >
            <h3>{booking ? t("Другие гости") : t("Посадить гостей")}</h3>
            <div className="floor-guests">
              <span>
                <UsersRound size={18} />
                {t("Гостей")}
              </span>
              <div className="floor-stepper-box">
                <button
                  type="button"
                  aria-label={t("Меньше гостей")}
                  disabled={guests <= 1}
                  onClick={() => setGuests((value) => Math.max(1, value - 1))}
                >
                  <Minus size={18} />
                </button>
                <output aria-live="polite">{guests}</output>
                <button
                  type="button"
                  aria-label={t("Больше гостей")}
                  onClick={() => setGuests((value) => Math.min(20, value + 1))}
                >
                  <Plus size={18} />
                </button>
              </div>
            </div>
            {guests > table.seats && (
              <p className="floor-walk-in-warn">
                {t("За столом {seats} мест — гостей больше", { seats: table.seats })}
              </p>
            )}
            <input
              value={guestName}
              maxLength={120}
              placeholder={t("Имя гостя (необязательно)")}
              aria-label={t("Имя гостя (необязательно)")}
              onChange={(event) => setGuestName(event.target.value)}
            />
          </form>
        )}
      </section>
    </PanelPane>
  );
}

// What the table's open bill is made of. The live floor carries only the total, so the lines come
// from the venue's open bills, again whenever the total changes.
function BillLines({
  venueID,
  billID,
  total,
  currency,
}: {
  venueID: string;
  billID: string;
  total: number;
  currency: string;
}) {
  const { t } = useI18n();
  const [loaded, setLoaded] = useState<{ key: string; bill?: OpenTableBill; failed?: boolean }>();
  const key = `${billID}:${total}`;
  useEffect(() => {
    const request = new AbortController();
    listOpenBills(venueID, request.signal)
      .then((bills) => setLoaded({ key, bill: bills.find((item) => item.id === billID) }))
      .catch(() => {
        if (!request.signal.aborted) setLoaded({ key, failed: true });
      });
    return () => request.abort();
  }, [venueID, billID, key]);

  if (!loaded || loaded.key !== key) return null;
  if (loaded.failed || !loaded.bill) {
    return <p className="floor-bill-note">{t("Не удалось загрузить состав счёта")}</p>;
  }
  const bill = loaded.bill;
  const amount = (minor: number) => money(minor / 100, bill.currency || currency);
  const extras = [
    { label: "Чаевые", value: bill.tip_minor },
    { label: "Сервисный сбор", value: bill.service_fee_minor },
    { label: "Налог", value: bill.tax_minor },
  ].filter((extra) => extra.value > 0);
  return (
    <ul className="floor-bill-lines" aria-label={t("Состав счёта")}>
      {bill.items.map((item, index) => (
        <li key={`${item.order_id}-${index}`}>
          <span>
            <b>{item.quantity} ×</b> {item.name}
          </span>
          <strong>{amount(item.total_minor)}</strong>
        </li>
      ))}
      {extras.map((extra) => (
        <li key={extra.label} className="extra">
          <span>{t(extra.label)}</span>
          <strong>{amount(extra.value)}</strong>
        </li>
      ))}
    </ul>
  );
}
