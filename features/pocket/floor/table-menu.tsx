"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import {
  Armchair,
  CalendarCheck,
  LogOut,
  PanelRightOpen,
  ReceiptText,
  X,
  type LucideIcon,
} from "lucide-react";
import type { LiveBooking, LiveTable } from "../../../lib/floor-api";
import { tableGeometry, type FloorTable } from "./floor-model";
import { durationLabel, minutesBetween, stateLabel } from "./live-side";
import { useI18n } from "../i18n";
import { money } from "../ui";

type Action = {
  id: string;
  icon: LucideIcon;
  label: string;
  meta?: string;
  tone?: "primary" | "danger";
  run: () => void;
};

// The menu that opens next to a table on the live floor: what can be done with it right now.
// It opens to the right of the table, or to the left near the right edge, and upwards near the
// bottom. The details stay in the side panel.
export function TableMenu({
  table,
  live,
  booking,
  now,
  currency,
  busy,
  formatTime,
  onClose,
  onSeatBooking,
  onSeatWalkIn,
  onBill,
  onRelease,
  onDetails,
}: {
  table: FloorTable;
  live?: LiveTable;
  booking?: LiveBooking;
  now: number;
  currency: string;
  busy: boolean;
  formatTime: (value: string) => string;
  onClose: () => void;
  onSeatBooking: (booking: LiveBooking) => void;
  onSeatWalkIn: () => void;
  onBill: () => void;
  onRelease: () => void;
  onDetails: () => void;
}) {
  const { t } = useI18n();
  const root = useRef<HTMLDivElement>(null);
  const state = live?.state ?? "free";
  const party = live?.party;
  const bill = live?.bill;

  useEffect(() => {
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", escape);
    root.current?.querySelector<HTMLButtonElement>("[role=menuitem]")?.focus();
    return () => document.removeEventListener("keydown", escape);
  }, [onClose]);

  const actions: Action[] = [];
  if (state === "occupied") {
    if (bill)
      actions.push({
        id: "bill",
        icon: ReceiptText,
        label: "Счёт",
        meta: money(bill.total_minor / 100, currency),
        tone: "primary",
        run: onBill,
      });
    if (party)
      actions.push({
        id: "release",
        icon: LogOut,
        label: "Освободить стол",
        tone: "danger",
        run: onRelease,
      });
  } else {
    if (booking)
      actions.push({
        id: "booking",
        icon: CalendarCheck,
        label: state === "reserved" ? "Гости пришли — посадить" : "Посадить по брони",
        meta: formatTime(booking.starts_at),
        tone: "primary",
        run: () => onSeatBooking(booking),
      });
    actions.push({
      id: "walk-in",
      icon: Armchair,
      label: "Посадить гостей",
      tone: booking ? undefined : "primary",
      run: onSeatWalkIn,
    });
  }
  actions.push({ id: "details", icon: PanelRightOpen, label: "Подробнее о столе", run: onDetails });

  const summary = party
    ? `${party.guest_name || t("Без брони")} · ${t("{guests} из {seats}", {
        guests: party.guest_count,
        seats: table.seats,
      })} · ${durationLabel(t, minutesBetween(Date.parse(party.seated_at), now))}`
    : state === "occupied"
      ? t("Гости заказали по QR-коду")
      : booking
        ? `${formatTime(booking.starts_at)} · ${booking.guest_name} · ${t("Гостей: {count}", {
            count: booking.guest_count,
          })}`
        : `${t("Мест: {count}", { count: table.seats })} · ${t("без броней")}`;

  const { width, height } = tableGeometry(table);
  const flip = table.x >= 55;
  const low = table.y >= 50;
  const style: CSSProperties = {
    left: flip ? "auto" : `calc(${table.x}% + ${width + 24}px)`,
    right: flip ? `calc(${100 - table.x}% + 24px)` : "auto",
    top: low ? "auto" : `calc(${table.y}% - 12px)`,
    bottom: low ? `calc(${100 - table.y}% - ${height + 12}px)` : "auto",
  };

  return (
    <div
      ref={root}
      className={`floor-table-menu ${flip ? "flip" : ""} ${low ? "low" : ""}`}
      style={style}
      role="menu"
      aria-label={t("Действия со столом")}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
    >
      <header>
        <div>
          <p className="floor-table-menu-title">
            <strong>{t("Стол {number}", { number: table.id })}</strong>
            <span className={`floor-state state-${state}`}>{t(stateLabel(state))}</span>
          </p>
          <p className="floor-table-menu-sub">{summary}</p>
        </div>
        <button type="button" aria-label={t("Закрыть")} onClick={onClose}>
          <X size={17} />
        </button>
      </header>
      {actions.map(({ id, icon: Icon, label, meta, tone, run }) => (
        <button
          type="button"
          role="menuitem"
          key={id}
          className={tone ?? ""}
          disabled={busy && id !== "details"}
          onClick={run}
        >
          <span className="floor-table-menu-icon">
            <Icon size={17} />
          </span>
          <span className="floor-table-menu-label">{t(label)}</span>
          {meta && <small>{meta}</small>}
        </button>
      ))}
    </div>
  );
}
