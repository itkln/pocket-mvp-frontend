"use client";

import {
  invalidLegalFields,
  legalFields,
  readLegalDetails,
  type LegalField,
} from "../../../lib/legal-details";
import type { VenueInput } from "../../../lib/owner-api";
import { useI18n } from "../i18n";
import { Field, PanelTitle } from "../ui";

const fields: Record<LegalField, { label: string; placeholder: string; error: string }> = {
  name: {
    label: "Название юрлица",
    placeholder: "Bistro s. r. o.",
    error: "Укажите название юрлица",
  },
  address: {
    label: "Юридический адрес",
    placeholder: "Hlavná 1, 811 01 Bratislava",
    error: "Укажите юридический адрес",
  },
  ico: { label: "IČO", placeholder: "12345678", error: "Проверьте IČO: 8 цифр" },
  dic: { label: "DIČ", placeholder: "1234567890", error: "Проверьте DIČ: 10 цифр" },
  ic_dph: {
    label: "IČ DPH, если платите DPH",
    placeholder: "SK1234567890",
    error: "Проверьте IČ DPH: SK и 10 цифр",
  },
};

// The company that sells, for the guest's receipt. It often differs from the venue's own name and
// address. Errors show once a save was tried.
export function LegalSettings({
  draft,
  setDraft,
  checked,
}: {
  draft: VenueInput;
  setDraft: React.Dispatch<React.SetStateAction<VenueInput>>;
  checked: boolean;
}) {
  const { t } = useI18n();
  const details = readLegalDetails(draft.settings?.legal);
  const country = draft.country_code ?? "SK";
  const invalid = checked ? invalidLegalFields(details, country) : [];
  const change = (field: LegalField, value: string) =>
    setDraft((current) => ({
      ...current,
      settings: {
        ...current.settings,
        legal: { ...readLegalDetails(current.settings?.legal), [field]: value },
      },
    }));
  return (
    <>
      <PanelTitle
        title={t("Реквизиты")}
        subtitle={t("Компания, которая продаёт гостю. Нужна для чеков, на странице её не видно.")}
      />
      <div className="form-grid">
        {legalFields.map((field) => {
          const bad = invalid.includes(field);
          const { label, placeholder, error } = fields[field];
          const id = `legal-${field}-error`;
          return (
            <Field label={t(label)} wide={field === "name" || field === "address"} key={field}>
              <input
                value={details[field]}
                placeholder={placeholder}
                maxLength={field === "name" ? 200 : field === "address" ? 300 : 30}
                inputMode={
                  country === "SK" && (field === "ico" || field === "dic") ? "numeric" : undefined
                }
                aria-invalid={bad || undefined}
                aria-describedby={bad ? id : undefined}
                onChange={(event) => change(field, event.target.value)}
              />
              {bad && (
                <small id={id} className="form-error" role="alert">
                  {t(
                    country === "SK" || field === "name" || field === "address"
                      ? error
                      : "Проверьте номер",
                  )}
                </small>
              )}
            </Field>
          );
        })}
      </div>
    </>
  );
}
