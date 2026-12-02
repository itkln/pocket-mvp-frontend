"use client";

import { useCallback, useRef, useState } from "react";
import { Plus } from "lucide-react";
import type { FloorFixture } from "./floor-model";
import { useDismiss } from "../use-dismiss";
import { useI18n } from "../i18n";

export type AddKind = "table" | "round" | FloorFixture["type"];

// Tables first, then the parts of the room; the icon is a small drawing of what lands on the plan.
const items: Array<{ kind: AddKind; label: string; divider?: boolean }> = [
  { kind: "table", label: "Стол" },
  { kind: "round", label: "Круглый стол" },
  { kind: "wall", label: "Стена", divider: true },
  { kind: "window", label: "Окно" },
  { kind: "bar", label: "Бар" },
  { kind: "entrance", label: "Вход" },
];

// The round "+" in the corner of the plan; its menu opens upwards. The new item lands on the
// plan selected.
export function AddMenu({ onAdd }: { onAdd: (kind: AddKind) => void }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useDismiss(
    open,
    root,
    useCallback(() => setOpen(false), []),
  );

  return (
    <div className="floor-add" ref={root}>
      {open && (
        <div className="floor-add-menu" role="menu" aria-label={t("Что добавить")}>
          {items.map(({ kind, label, divider }) => (
            <button
              type="button"
              role="menuitem"
              key={kind}
              className={divider ? "divided" : undefined}
              onClick={() => {
                setOpen(false);
                onAdd(kind);
              }}
            >
              <span className="floor-add-icon" aria-hidden="true">
                <i className={kind} />
              </span>
              {t(label)}
            </button>
          ))}
        </div>
      )}
      <button
        type="button"
        className="floor-add-trigger"
        aria-label={t("Добавить")}
        title={t("Добавить")}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Plus size={26} strokeWidth={2.4} />
      </button>
    </div>
  );
}
