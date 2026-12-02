"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  Copy,
  Minus,
  Plus,
  QrCode,
  RotateCcw,
  RotateCw,
  Trash2,
} from "lucide-react";
import { useDismiss } from "../use-dismiss";
import { useI18n } from "../i18n";
import { plural } from "../plural";
import {
  fixtureLabel,
  type FloorFixture,
  type FloorSelection,
  type FloorTable,
  type VenueFloor,
} from "./floor-model";

type Translate = ReturnType<typeof useI18n>["t"];
export const seatsLabel = (t: Translate, count: number) =>
  t(plural(count, ["{count} место", "{count} места", "{count} мест"]), { count });
export const tablesLabel = (t: Translate, count: number) =>
  t(plural(count, ["{count} стол", "{count} стола", "{count} столов"]), { count });

// The editor's side panel shows one thing: the chosen table, the chosen fixture, or, with nothing
// chosen, the hall with its tables. Every change applies at once; the plan saves by itself.
export function EditorSide({
  floors,
  floor,
  table,
  fixture,
  onSelect,
  onSaveTable,
  onMoveTable,
  onDuplicate,
  onQr,
  onDeleteTable,
  onUpdateFixture,
  onDeleteFixture,
  onDeleteFloor,
}: {
  floors: VenueFloor[];
  floor: VenueFloor;
  table?: FloorTable;
  fixture?: FloorFixture;
  onSelect: (selection: FloorSelection) => void;
  onSaveTable: (id: string, seats: number, shape: FloorTable["shape"]) => void;
  onMoveTable: (floorId: string) => void;
  onDuplicate: () => void;
  onQr: () => void;
  onDeleteTable: () => void;
  onUpdateFixture: (changes: Partial<Pick<FloorFixture, "rotation" | "size">>) => void;
  onDeleteFixture: () => void;
  onDeleteFloor: () => void;
}) {
  const { t } = useI18n();
  const back = () => onSelect(null);

  if (table) {
    return (
      <EditorPane
        title={t("Стол {number}", { number: table.id })}
        subtitle={floor.name}
        onBack={back}
        footer={
          <button type="button" className="floor-edit-danger" onClick={onDeleteTable}>
            <Trash2 size={17} />
            {t("Удалить стол")}
          </button>
        }
      >
        <TableFields key={table.id} table={table} onSave={onSaveTable} />
        <HallPicker floors={floors} current={floor} onMove={onMoveTable} />
        <div className="floor-edit-actions">
          <button type="button" onClick={onDuplicate}>
            <Copy size={20} />
            {t("Дублировать")}
          </button>
          <button type="button" onClick={onQr}>
            <QrCode size={20} />
            {t("QR-код")}
          </button>
        </div>
        <small className="floor-edit-hint">{t("Перетаскивайте стол прямо на плане.")}</small>
      </EditorPane>
    );
  }

  if (fixture) {
    const size = fixture.size ?? 100;
    return (
      <EditorPane
        title={t(fixtureLabel(fixture.type))}
        subtitle={floor.name}
        onBack={back}
        footer={
          <button type="button" className="floor-edit-danger" onClick={onDeleteFixture}>
            <Trash2 size={17} />
            {t("Удалить с плана")}
          </button>
        }
      >
        <Stepper
          label={t("Поворот")}
          value={`${fixture.rotation}°`}
          less={{
            label: t("Повернуть влево на 45 градусов"),
            icon: <RotateCcw size={16} />,
            onClick: () => onUpdateFixture({ rotation: (fixture.rotation - 45 + 360) % 360 }),
          }}
          more={{
            label: t("Повернуть вправо на 45 градусов"),
            icon: <RotateCw size={16} />,
            onClick: () => onUpdateFixture({ rotation: (fixture.rotation + 45) % 360 }),
          }}
        />
        <Stepper
          label={t("Размер")}
          value={`${size}%`}
          less={{
            label: t("Уменьшить размер на 10 процентов"),
            disabled: size <= 50,
            onClick: () => onUpdateFixture({ size: Math.max(50, size - 10) }),
          }}
          more={{
            label: t("Увеличить размер на 10 процентов"),
            disabled: size >= 160,
            onClick: () => onUpdateFixture({ size: Math.min(160, size + 10) }),
          }}
        />
        <small className="floor-edit-hint">{t("Перетаскивайте элемент прямо на плане.")}</small>
      </EditorPane>
    );
  }

  const seats = floor.tables.reduce((sum, item) => sum + item.seats, 0);
  return (
    <EditorPane
      title={floor.name}
      subtitle={`${tablesLabel(t, floor.tables.length)} · ${seatsLabel(t, seats)}`}
      list
      footer={
        <>
          <small>{t("Нажмите на стол, чтобы изменить")}</small>
          <button
            type="button"
            className="floor-edit-danger"
            aria-label={t("Удалить зал «{name}»", { name: floor.name })}
            onClick={onDeleteFloor}
          >
            {t("Удалить зал")}
          </button>
        </>
      }
    >
      {floor.tables.map((item) => (
        <button
          type="button"
          key={item.id}
          className="floor-edit-row"
          onClick={() => onSelect({ kind: "table", id: item.id })}
        >
          <span className={`floor-edit-mark ${item.shape === "round" ? "round" : ""}`}>
            {item.id}
          </span>
          <b>{t("Стол {number}", { number: item.id })}</b>
          <span>{seatsLabel(t, item.seats)}</span>
        </button>
      ))}
      {floor.fixtures.map((item) => (
        <button
          type="button"
          key={item.id}
          className="floor-edit-row"
          onClick={() => onSelect({ kind: "fixture", id: item.id })}
        >
          <span className={`floor-edit-mark fixture ${item.type}`} aria-hidden="true" />
          <b>{t(fixtureLabel(item.type))}</b>
        </button>
      ))}
      {floor.tables.length + floor.fixtures.length === 0 && (
        <p className="floor-edit-empty">
          {t("В зале пока нет столов. Добавьте первый кнопкой «+» внизу.")}
        </p>
      )}
    </EditorPane>
  );
}

function EditorPane({
  title,
  subtitle,
  onBack,
  list,
  footer,
  children,
}: {
  title: string;
  subtitle: string;
  onBack?: () => void;
  list?: boolean;
  footer: ReactNode;
  children: ReactNode;
}) {
  const { t } = useI18n();
  return (
    <section className="floor-edit" aria-label={title}>
      <header className={`floor-edit-head ${onBack ? "with-back" : ""}`}>
        {onBack && (
          <button
            type="button"
            className="floor-edit-back"
            aria-label={t("Назад к залу")}
            title={t("Назад к залу")}
            onClick={onBack}
          >
            <ChevronLeft size={18} />
          </button>
        )}
        <div>
          <strong>{title}</strong>
          <small>{subtitle}</small>
        </div>
      </header>
      <div className={`floor-edit-body ${list ? "list" : ""}`}>{children}</div>
      <footer className="floor-edit-foot">{footer}</footer>
    </section>
  );
}

type StepButton = { label: string; icon?: ReactNode; disabled?: boolean; onClick: () => void };
function Stepper({
  label,
  value,
  less,
  more,
}: {
  label: string;
  value: string | number;
  less: StepButton;
  more: StepButton;
}) {
  return (
    <div className="floor-edit-field" role="group" aria-label={label}>
      <span>{label}</span>
      <div className="floor-edit-stepper">
        <button
          type="button"
          aria-label={less.label}
          disabled={less.disabled}
          onClick={less.onClick}
        >
          {less.icon ?? <Minus size={16} />}
        </button>
        <output aria-live="polite">{value}</output>
        <button
          type="button"
          aria-label={more.label}
          disabled={more.disabled}
          onClick={more.onClick}
        >
          {more.icon ?? <Plus size={16} />}
        </button>
      </div>
    </div>
  );
}

function TableFields({
  table,
  onSave,
}: {
  table: FloorTable;
  onSave: (id: string, seats: number, shape: FloorTable["shape"]) => void;
}) {
  const { t } = useI18n();
  const [number, setNumber] = useState(table.id);
  const shape = table.shape ?? "square";
  const apply = () => {
    if (number.trim() && number.trim() !== table.id) onSave(number, table.seats, shape);
    else setNumber(table.id);
  };
  const setSeats = (seats: number) => onSave(table.id, Math.max(1, Math.min(12, seats)), shape);
  return (
    <>
      <label className="floor-edit-field">
        <span>{t("Номер")}</span>
        <input
          value={number}
          maxLength={12}
          onChange={(event) => setNumber(event.target.value)}
          onBlur={apply}
          onKeyDown={(event) => {
            if (event.key === "Enter") event.currentTarget.blur();
          }}
        />
      </label>
      <Stepper
        label={t("Мест")}
        value={table.seats}
        less={{
          label: t("Меньше мест"),
          disabled: table.seats <= 1,
          onClick: () => setSeats(table.seats - 1),
        }}
        more={{
          label: t("Больше мест"),
          disabled: table.seats >= 12,
          onClick: () => setSeats(table.seats + 1),
        }}
      />
      <div className="floor-edit-field" role="group" aria-label={t("Форма")}>
        <span>{t("Форма")}</span>
        <div className="floor-edit-segment">
          {(
            [
              ["square", "Прямоугольный"],
              ["round", "Круглый"],
            ] as const
          ).map(([value, label]) => (
            <button
              type="button"
              key={value}
              aria-pressed={shape === value}
              onClick={() => onSave(table.id, table.seats, value)}
            >
              {t(label)}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

// Moves the table to another hall; the list shows how full every hall is.
function HallPicker({
  floors,
  current,
  onMove,
}: {
  floors: VenueFloor[];
  current: VenueFloor;
  onMove: (floorId: string) => void;
}) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useDismiss(
    open,
    ref,
    useCallback(() => setOpen(false), []),
  );
  return (
    <div className="floor-edit-field floor-edit-hall" ref={ref}>
      <span id="floor-edit-hall-label">{t("Зал")}</span>
      <button
        type="button"
        className="floor-edit-select"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby="floor-edit-hall-label floor-edit-hall-value"
        onClick={() => setOpen((value) => !value)}
      >
        <span id="floor-edit-hall-value">{current.name}</span>
        <ChevronDown size={18} aria-hidden="true" />
      </button>
      {open && (
        <div className="floor-edit-options" role="listbox" aria-label={t("Перенести в зал")}>
          {floors.map((floor) => {
            const on = floor.id === current.id;
            return (
              <button
                type="button"
                role="option"
                key={floor.id}
                aria-selected={on}
                onClick={() => {
                  setOpen(false);
                  if (!on) onMove(floor.id);
                }}
              >
                <span>{floor.name}</span>
                <small>
                  {floor.tables.length ? tablesLabel(t, floor.tables.length) : t("пусто")}
                </small>
                <Check size={16} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
