"use client";

import { useId } from "react";
import { CircleX } from "lucide-react";
import type { TipDraft } from "../../../../lib/gratuity";
import { useI18n } from "../../i18n";

const options = [0, 5, 10, 15, "custom"] as const;
const quickAmounts = [2, 5, 10];

// Tip for the waiter on the final table bill: a segmented control, «Другая» opens an amount field.
export function BillTip({
  value,
  onChange,
  amount,
  money,
  symbol,
}: {
  value: TipDraft;
  onChange: (value: TipDraft) => void;
  // null while the custom amount is invalid.
  amount: number | null;
  money: (minor: number) => string;
  symbol: string;
}) {
  const { t } = useI18n();
  const id = useId();
  const pressed = (option: (typeof options)[number]) =>
    option === "custom"
      ? value.mode === "custom"
      : option === 0
        ? value.mode === "none"
        : value.mode === "percent" && value.percent === option;
  const custom = value.mode === "custom" ? value.value : "";
  return (
    <section className="dish-bill-tip" aria-labelledby={`${id}-title`}>
      <div className="dish-bill-tip-head">
        <h3 id={`${id}-title`}>{t("Чаевые официанту")}</h3>
        <span aria-live="polite">
          {amount ? `+ ${money(amount)}` : amount === null ? "—" : t("Без чаевых")}
        </span>
      </div>
      <div className="dish-bill-tip-options">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={pressed(option)}
            onClick={() =>
              onChange(
                option === "custom"
                  ? { mode: "custom", value: custom }
                  : option === 0
                    ? { mode: "none" }
                    : { mode: "percent", percent: option },
              )
            }
          >
            {option === "custom" ? t("Другая") : option === 0 ? t("Нет") : `${option}%`}
          </button>
        ))}
      </div>
      {value.mode === "custom" && (
        <div className="dish-bill-tip-custom">
          <label className={amount === null && custom ? "invalid" : ""}>
            <span aria-hidden="true">{symbol}</span>
            <input
              autoFocus
              inputMode="decimal"
              autoComplete="off"
              maxLength={9}
              placeholder="0,00"
              aria-label={t("Сумма чаевых")}
              aria-invalid={amount === null && custom.length > 0}
              value={custom}
              onChange={(event) =>
                onChange({
                  mode: "custom",
                  value: event.target.value.replace(/[^0-9.,]/g, "").slice(0, 9),
                })
              }
            />
            {custom && (
              <button
                type="button"
                aria-label={t("Очистить")}
                onClick={() => onChange({ mode: "custom", value: "" })}
              >
                <CircleX size={18} />
              </button>
            )}
          </label>
          <div className="dish-bill-tip-quick">
            {quickAmounts.map((quick) => (
              <button
                key={quick}
                type="button"
                onClick={() => onChange({ mode: "custom", value: String(quick) })}
              >
                {money(quick * 100).replace(/[.,]00(?=\D*$)/, "")}
              </button>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
