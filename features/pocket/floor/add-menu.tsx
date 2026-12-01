"use client";

import { useEffect, useRef, useState } from "react";
import { Circle, DoorOpen, PanelsTopLeft, Plus, Square, Wine, type LucideIcon } from "lucide-react";
import type { FloorFixture } from "./floor-model";
import { useI18n } from "../i18n";

export type AddKind = "table" | "round" | FloorFixture["type"];

const items: Array<{ kind: AddKind; label: string; hint: string; icon: LucideIcon }> = [
  { kind: "table", label: "Стол", hint: "4 места", icon: Square },
  { kind: "round", label: "Круглый стол", hint: "4 места", icon: Circle },
  { kind: "bar", label: "Бар", hint: "Стойка", icon: Wine },
  { kind: "window", label: "Окно", hint: "У стены", icon: PanelsTopLeft },
  { kind: "entrance", label: "Вход", hint: "Дверь", icon: DoorOpen },
];

// One "add" button for the editor: tables and fixtures open from it upwards, so the plan keeps
// its space. The new item lands on the plan selected.
export function AddMenu({ onAdd }: { onAdd: (kind: AddKind) => void }) {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const close = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div className="floor-add" ref={root}>
      <button
        type="button"
        className="floor-add-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <Plus size={18} />
        {t("Добавить")}
      </button>
      {open && (
        <div className="floor-add-menu" role="menu" aria-label={t("Элементы зала")}>
          {items.map(({ kind, label, hint, icon: Icon }) => (
            <button
              type="button"
              role="menuitem"
              key={kind}
              onClick={() => {
                setOpen(false);
                onAdd(kind);
              }}
            >
              <span className="floor-add-icon">
                <Icon size={18} />
              </span>
              <b>{t(label)}</b>
              <small>{t(hint)}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
