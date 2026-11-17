"use client";

import { Clock3, UserRound } from "lucide-react";
import type { LiveFloor, LiveTable } from "../../../lib/floor-api";
import { useI18n } from "../i18n";
import { venueRoleLabels } from "../model";

// The caller's shift and, for those who manage shifts, everyone else on shift. Tables are
// assigned to a shift; ending it leaves its tables without a waiter.
export function ShiftCard({
  floor,
  busy,
  formatTime,
  onStart,
  onEnd,
}: {
  floor: LiveFloor | null;
  busy: boolean;
  formatTime: (value: string) => string;
  onStart: () => void;
  onEnd: (shiftID?: string) => void;
}) {
  const { t } = useI18n();
  if (!floor || (!floor.can_start_shift && !floor.can_manage_shifts)) return null;
  const mine = floor.shifts.find((shift) => shift.mine);
  const colleagues = floor.shifts.filter((shift) => !shift.mine);
  return (
    <section className="floor-card floor-shift" aria-label={t("Смена")}>
      <header>
        <div>
          <h2>{t("Смена")}</h2>
          <p>
            {mine
              ? t("На смене с {time}", { time: formatTime(mine.started_at) })
              : floor.can_start_shift
                ? t("Начните смену, чтобы брать столы")
                : t("Назначайте столы сотрудникам на смене")}
          </p>
        </div>
        {floor.can_start_shift &&
          (mine ? (
            <button
              type="button"
              className="floor-btn soft small"
              disabled={busy}
              onClick={() => onEnd()}
            >
              {t("Завершить смену")}
            </button>
          ) : (
            <button
              type="button"
              className="floor-btn dark small"
              disabled={busy}
              onClick={onStart}
            >
              <Clock3 size={17} />
              {t("Начать смену")}
            </button>
          ))}
      </header>
      {mine && (
        <p className="floor-shift-tables">
          {mine.tables.length
            ? t("Мои столы: {tables}", { tables: mine.tables.join(", ") })
            : t("Выберите стол на плане и нажмите «Взять стол»")}
        </p>
      )}
      {floor.can_manage_shifts && (
        <>
          <h3>{t("Сейчас на смене")}</h3>
          {colleagues.length === 0 ? (
            <p className="floor-side-note">{t("Других сотрудников на смене нет")}</p>
          ) : (
            <ul>
              {colleagues.map((shift) => (
                <li key={shift.id}>
                  <UserRound size={18} aria-hidden="true" />
                  <span>
                    <strong>{shift.staff_name}</strong>
                    <small>
                      {t(venueRoleLabels[shift.role] ?? "")} ·{" "}
                      {t("с {time}", { time: formatTime(shift.started_at) })} ·{" "}
                      {shift.tables.length
                        ? t("Столы: {tables}", { tables: shift.tables.join(", ") })
                        : t("Без столов")}
                    </small>
                  </span>
                  <button
                    type="button"
                    className="floor-btn white small"
                    disabled={busy}
                    onClick={() => onEnd(shift.id)}
                  >
                    {t("Завершить")}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}

// Who serves the selected table. A waiter takes a free table for their shift and leaves their
// own; a manager picks anyone on shift.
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
  if (!floor || (!floor.can_start_shift && !floor.can_manage_shifts)) return null;
  const waiter = live?.waiter;
  const mine = floor.shifts.find((shift) => shift.mine);
  if (floor.can_manage_shifts) {
    return (
      <label className="floor-waiter">
        <span>{t("Официант")}</span>
        <select
          value={waiter?.shift_id ?? ""}
          disabled={busy || (floor.shifts.length === 0 && !waiter)}
          onChange={(event) => onAssign(event.target.value)}
        >
          <option value="">
            {floor.shifts.length ? t("Не назначен") : t("Никого нет на смене")}
          </option>
          {floor.shifts.map((shift) => (
            <option key={shift.id} value={shift.id}>
              {shift.staff_name}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <div className="floor-waiter">
      <span>{t("Официант")}</span>
      <strong>{waiter ? (waiter.mine ? t("Вы") : waiter.name) : t("Не назначен")}</strong>
      {waiter?.mine ? (
        <button
          type="button"
          className="floor-btn white small"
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
            className="floor-btn dark small"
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
