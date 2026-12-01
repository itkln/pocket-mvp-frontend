"use client";

import type { CSSProperties } from "react";
import { Circle, Copy, Minus, Plus, RotateCcw, RotateCw, Square, Trash2 } from "lucide-react";
import { tableGeometry, type FloorFixture, type FloorTable } from "./floor-model";
import { useI18n } from "../i18n";

// Quick edits right on the plan, above the selected item. Everything else is in the side panel.
// The bar sits in the scaled canvas and scales back, so it keeps its size at any zoom.
export function TableToolbar({
  table,
  onSeats,
  onShape,
  onDuplicate,
  onDelete,
}: {
  table: FloorTable;
  onSeats: (seats: number) => void;
  onShape: (shape: FloorTable["shape"]) => void;
  onDuplicate: () => void;
  onDelete: () => void;
}) {
  const { t } = useI18n();
  const { width, height } = tableGeometry(table);
  const round = table.shape === "round";
  // Near the top edge the bar goes under the table.
  const below = table.y < 14;
  const style: CSSProperties = {
    left: `calc(${table.x}% + ${width / 2}px)`,
    top: below ? `calc(${table.y}% + ${height + 30}px)` : `calc(${table.y}% - 30px)`,
  };
  return (
    <div
      className={`floor-toolbar ${below ? "below" : ""}`}
      style={style}
      role="toolbar"
      aria-label={t("Стол {number}", { number: table.id })}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        aria-label={t("Меньше мест")}
        title={t("Меньше мест")}
        disabled={table.seats <= 1}
        onClick={() => onSeats(table.seats - 1)}
      >
        <Minus size={17} />
      </button>
      <output aria-live="polite">{t("Мест: {count}", { count: table.seats })}</output>
      <button
        type="button"
        aria-label={t("Больше мест")}
        title={t("Больше мест")}
        disabled={table.seats >= 12}
        onClick={() => onSeats(table.seats + 1)}
      >
        <Plus size={17} />
      </button>
      <i aria-hidden="true" />
      <button
        type="button"
        aria-label={t(round ? "Прямоугольный" : "Круглый")}
        title={t(round ? "Прямоугольный" : "Круглый")}
        onClick={() => onShape(round ? "square" : "round")}
      >
        {round ? <Square size={17} /> : <Circle size={17} />}
      </button>
      <button
        type="button"
        aria-label={t("Дублировать")}
        title={t("Дублировать")}
        onClick={onDuplicate}
      >
        <Copy size={17} />
      </button>
      <button
        type="button"
        className="danger"
        aria-label={t("Удалить стол")}
        title={t("Удалить стол")}
        onClick={onDelete}
      >
        <Trash2 size={17} />
      </button>
    </div>
  );
}

export function FixtureToolbar({
  fixture,
  onRotate,
  onDelete,
}: {
  fixture: FloorFixture;
  onRotate: (rotation: number) => void;
  onDelete: () => void;
}) {
  const { t } = useI18n();
  const below = fixture.y < 14;
  const size = fixture.size ?? 100;
  // Centred over the item: a bar is 36% of the plan wide, an entrance 84px, a window hangs
  // to the left of its point.
  const left =
    fixture.type === "bar"
      ? `calc(${fixture.x}% + ${(18 * size) / 100}%)`
      : fixture.type === "entrance"
        ? `calc(${fixture.x}% + ${(42 * size) / 100}px)`
        : `calc(${fixture.x}% - 20px)`;
  const style: CSSProperties = {
    left,
    top: below ? `calc(${fixture.y}% + 72px)` : `calc(${fixture.y}% - 16px)`,
  };
  return (
    <div
      className={`floor-toolbar ${below ? "below" : ""}`}
      style={style}
      role="toolbar"
      aria-label={t("Элементы зала")}
      onPointerDown={(event) => event.stopPropagation()}
    >
      <button
        type="button"
        aria-label={t("Повернуть влево на 45 градусов")}
        title={t("Повернуть влево на 45 градусов")}
        onClick={() => onRotate((fixture.rotation - 45 + 360) % 360)}
      >
        <RotateCcw size={17} />
      </button>
      <output>{fixture.rotation}°</output>
      <button
        type="button"
        aria-label={t("Повернуть вправо на 45 градусов")}
        title={t("Повернуть вправо на 45 градусов")}
        onClick={() => onRotate((fixture.rotation + 45) % 360)}
      >
        <RotateCw size={17} />
      </button>
      <i aria-hidden="true" />
      <button
        type="button"
        className="danger"
        aria-label={t("Удалить с плана")}
        title={t("Удалить с плана")}
        onClick={onDelete}
      >
        <Trash2 size={17} />
      </button>
    </div>
  );
}
