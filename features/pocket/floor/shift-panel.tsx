"use client";

import { useState } from "react";
import { ChevronDown, UserRound, UsersRound } from "lucide-react";
import type { LiveFloor, LiveTable } from "../../../lib/floor-api";
import { useI18n } from "../i18n";
import { venueRoleLabels } from "../model";
import { PanelPane, durationLabel, minutesBetween } from "./live-side";

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase())
    .join("") || "?";

// The shift tab: the caller's own shift as a card (when they can work shifts), then everyone
// else on shift for those who manage shifts. Ending a shift leaves its tables without a waiter.
export function ShiftCard({
  floor,
  now,
  busy,
  formatTime,
  onStart,
  onEnd,
}: {
  floor: LiveFloor | null;
  now: number;
  busy: boolean;
  formatTime: (value: string) => string;
  onStart: () => void;
  onEnd: (shiftID?: string) => void;
}) {
  const { t } = useI18n();
  if (!floor) {
    return (
      <PanelPane>
        <p className="floor-side-note">{t("Загружаем")}</p>
      </PanelPane>
    );
  }
  if (!floor.can_start_shift && !floor.can_manage_shifts) {
    return (
      <PanelPane>
        <p className="floor-side-note">{t("Сменами управляет администратор.")}</p>
      </PanelPane>
    );
  }
  const mine = floor.shifts.find((shift) => shift.mine);
  const colleagues = floor.shifts.filter((shift) => !shift.mine);
  const myGuests = mine
    ? floor.tables
        .filter((table) => mine.tables.includes(table.identifier))
        .reduce((sum, table) => sum + (table.party?.guest_count ?? 0), 0)
    : 0;
  const footer = floor.can_start_shift ? (
    mine ? (
      <button type="button" className="floor-secondary" disabled={busy} onClick={() => onEnd()}>
        {t("Завершить смену")}
      </button>
    ) : (
      <button type="button" className="floor-primary" disabled={busy} onClick={onStart}>
        {t("Начать смену")}
      </button>
    )
  ) : undefined;

  return (
    <PanelPane footer={footer}>
      <section className="floor-shift" aria-label={t("Смена")}>
        {floor.can_start_shift && (
          <>
            <header className="floor-table-hero">
              <span className={`floor-table-badge floor-me ${mine ? "on" : ""}`} aria-hidden="true">
                {t("ВЫ")}
              </span>
              <div>
                <h2>{t("Моя смена")}</h2>
                <p>
                  {mine
                    ? `${t(venueRoleLabels[mine.role] ?? "")} · ${t("с {time}", {
                        time: formatTime(mine.started_at),
                      })}`
                    : t("Начните смену, чтобы брать столы")}
                </p>
              </div>
              <span className={`floor-state ${mine ? "state-occupied" : ""}`}>
                {mine ? t("На смене") : t("Не на смене")}
              </span>
            </header>
            {mine && (
              <dl className="floor-facts">
                <div>
                  <dt>{t("Длительность")}</dt>
                  <dd>{durationLabel(t, minutesBetween(Date.parse(mine.started_at), now))}</dd>
                </div>
                <div>
                  <dt>{t("Мои столы")}</dt>
                  <dd>{mine.tables.length ? mine.tables.join(", ") : "—"}</dd>
                </div>
                <div>
                  <dt>{t("Гостей за столами")}</dt>
                  <dd>{myGuests}</dd>
                </div>
              </dl>
            )}
            {mine && !mine.tables.length && (
              <p className="floor-side-note">
                {t("Выберите стол на плане и нажмите «Взять стол»")}
              </p>
            )}
          </>
        )}
        {floor.can_manage_shifts && (
          <div className="floor-staff-block">
            <h3>
              {t("Сейчас работают")}
              <span>{colleagues.length}</span>
            </h3>
            {colleagues.length === 0 ? (
              floor.can_start_shift ? (
                <p className="floor-side-note">{t("Других сотрудников на смене нет.")}</p>
              ) : (
                <div className="floor-side-empty">
                  <span>
                    <UsersRound size={22} />
                  </span>
                  <strong>{t("Других сотрудников на смене нет.")}</strong>
                  <small>
                    {t(
                      "Когда сотрудник начнёт смену в своём кабинете, ему можно будет давать столы.",
                    )}
                  </small>
                </div>
              )
            ) : (
              <ul className="floor-staff">
                {colleagues.map((shift) => (
                  <li key={shift.id}>
                    <span className="floor-avatar" aria-hidden="true">
                      {initials(shift.staff_name)}
                    </span>
                    <span>
                      <strong>{shift.staff_name}</strong>
                      <small>
                        {t("с {time}", { time: formatTime(shift.started_at) })} ·{" "}
                        {shift.tables.length
                          ? t("Столы: {tables}", { tables: shift.tables.join(", ") })
                          : t("Без столов")}
                      </small>
                    </span>
                    <button
                      type="button"
                      className="floor-link-danger"
                      aria-label={t("Завершить смену: {name}", { name: shift.staff_name })}
                      disabled={busy}
                      onClick={() => onEnd(shift.id)}
                    >
                      {t("Завершить")}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>
    </PanelPane>
  );
}

// Who serves the selected table. A manager opens the row and picks anyone on shift; a waiter
// takes a free table for their shift and leaves their own.
export function TableWaiter({
  floor,
  live,
  busy,
  onAssign,
}: {
  floor: LiveFloor | null;
  live?: LiveTable;
  busy: boolean;
  onAssign: (shiftID: string) => void;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  if (!floor || (!floor.can_start_shift && !floor.can_manage_shifts)) return null;
  const waiter = live?.waiter;
  const mine = floor.shifts.find((shift) => shift.mine);
  const name = waiter ? (waiter.mine ? t("Вы") : waiter.name) : t("Не назначен");
  const avatar = (
    <span className={`floor-row-icon ${waiter ? "named" : ""}`} aria-hidden="true">
      {waiter ? initials(waiter.name) : <UserRound size={17} />}
    </span>
  );

  if (floor.can_manage_shifts) {
    if (floor.shifts.length === 0 && !waiter) {
      return (
        <div className="floor-row floor-waiter">
          {avatar}
          <span className="floor-row-text">
            <small>{t("Официант")}</small>
            <span className="muted">{t("Никто не на смене")}</span>
          </span>
        </div>
      );
    }
    const options = [
      { id: "", name: t("Не назначен"), meta: "" },
      ...floor.shifts.map((shift) => ({
        id: shift.id,
        name: shift.mine ? t("Вы") : shift.staff_name,
        meta: shift.tables.length
          ? t("Столы: {tables}", { tables: shift.tables.join(", ") })
          : t("Без столов"),
      })),
    ];
    return (
      <div className={`floor-row-group floor-waiter ${open ? "open" : ""}`}>
        <button
          type="button"
          className="floor-row"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-label={`${t("Официант")}: ${name}`}
          disabled={busy}
          onClick={() => setOpen((value) => !value)}
        >
          {avatar}
          <span className="floor-row-text">
            <small>{t("Официант")}</small>
            <strong>{name}</strong>
          </span>
          <ChevronDown size={18} className={`floor-row-chevron ${open ? "open" : ""}`} />
        </button>
        {open && (
          <div className="floor-row-options" role="listbox" aria-label={t("Официант")}>
            {options.map((option) => {
              const current = (waiter?.shift_id ?? "") === option.id;
              return (
                <button
                  type="button"
                  role="option"
                  aria-selected={current}
                  key={option.id || "none"}
                  onClick={() => {
                    setOpen(false);
                    if (!current) onAssign(option.id);
                  }}
                >
                  <span>{option.name}</span>
                  {option.meta && <small>{option.meta}</small>}
                </button>
              );
            })}
          </div>
        )}
      </div>
    );
  }
  return (
    <div className="floor-row floor-waiter">
      {avatar}
      <span className="floor-row-text">
        <small>{t("Официант")}</small>
        <strong>{name}</strong>
      </span>
      {waiter?.mine ? (
        <button
          type="button"
          className="floor-secondary small"
          disabled={busy}
          onClick={() => onAssign("")}
        >
          {t("Снять с себя")}
        </button>
      ) : (
        !waiter &&
        mine && (
          <button
            type="button"
            className="floor-primary small"
            disabled={busy}
            onClick={() => onAssign(mine.id)}
          >
            {t("Взять стол")}
          </button>
        )
      )}
    </div>
  );
}
