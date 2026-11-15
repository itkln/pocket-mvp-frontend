"use client";

import { useEffect, useRef, useState } from "react";
import { Banknote, ChevronRight, CreditCard, Lock, X } from "lucide-react";
import { useI18n } from "../i18n";

// How a guest picks a payment method for the table bill. Only cash is wired: «Оплатить» calls the
// staff to settle (V-TBL-05). Apple Pay, Google Pay, the card and «Разделить оплату» are a design
// mock-up and do nothing yet: online payment is V-TBL-06, splitting the bill V-TBL-08.
export const tablePaymentMethods = [
  { id: "apple_pay", label: "Apple Pay", hint: "Оплата по Face ID" },
  { id: "google_pay", label: "Google Pay", hint: "Быстро и безопасно" },
  { id: "card", label: "Банковская карта", hint: "Visa, Mastercard" },
  { id: "cash", label: "Наличными официанту", hint: "Официант принесёт счёт" },
] as const;

function MethodBadge({ id }: { id: (typeof tablePaymentMethods)[number]["id"] }) {
  if (id === "card") return <CreditCard size={17} aria-hidden="true" />;
  if (id === "cash") return <Banknote size={17} aria-hidden="true" />;
  if (id === "apple_pay")
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
        <path
          fill="currentColor"
          d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"
        />
      </svg>
    );
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}
export type TablePaymentMethod = (typeof tablePaymentMethods)[number]["id"];

export function TablePaymentMethods({
  amount,
  onPayCash,
  calling = false,
  disabled = false,
}: {
  amount: string;
  onPayCash: () => void;
  calling?: boolean;
  disabled?: boolean;
}) {
  const { t } = useI18n();
  const [method, setMethod] = useState<TablePaymentMethod | "">("");
  const [sheetOpen, setSheetOpen] = useState(false);
  const sheetRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<number>(undefined);
  const selected = tablePaymentMethods.find(({ id }) => id === method);
  useEffect(() => {
    const sheet = sheetRef.current;
    const trigger = triggerRef.current;
    if (!sheetOpen || !sheet) return;
    sheet.showModal();
    return () => {
      sheet.close();
      trigger?.focus();
    };
  }, [sheetOpen]);
  useEffect(() => () => clearTimeout(closeTimer.current), []);
  const pick = (id: TablePaymentMethod) => {
    setMethod(id);
    // Leave the choice visible for a moment before the sheet goes away.
    clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setSheetOpen(false), 220);
  };
  const pay = () => {
    if (method === "cash") onPayCash();
  };
  return (
    <div className="dish-table-payment">
      <div className="dish-table-methods">
        <h3 id="dish-table-pay-with">{t("Оплатить через")}</h3>
        <button
          ref={triggerRef}
          type="button"
          className={`dish-table-method-trigger ${selected ? "selected" : ""}`}
          aria-haspopup="dialog"
          aria-labelledby="dish-table-pay-with dish-table-pay-choice"
          onClick={() => setSheetOpen(true)}
        >
          <span className={`dish-table-method-icon method-${selected?.id ?? "none"}`}>
            {selected ? (
              <MethodBadge id={selected.id} />
            ) : (
              <CreditCard size={20} aria-hidden="true" />
            )}
          </span>
          <span id="dish-table-pay-choice" className="dish-table-method-copy">
            {selected ? (
              <>
                <strong>{t(selected.label)}</strong>
                <small>{t(selected.hint)}</small>
              </>
            ) : (
              <span>{t("Выберите способ оплаты")}</span>
            )}
          </span>
          <ChevronRight size={20} aria-hidden="true" />
        </button>
        {method === "cash" && (
          <p className="dish-table-bill-note">
            {t("Сотрудник подойдёт к столу и примет оплату наличными.")}
          </p>
        )}
      </div>
      <div className="dish-table-payment-actions">
        <button type="button" className="dish-table-split" aria-label={t("Разделить оплату")}>
          {t("Разделить")}
        </button>
        <button
          type="button"
          className="dish-table-pay"
          disabled={!method || calling || disabled}
          aria-busy={calling}
          onClick={pay}
        >
          {t(calling ? "Вызываем сотрудника..." : "Оплатить {amount}", { amount })}
        </button>
      </div>
      {sheetOpen && (
        <dialog
          ref={sheetRef}
          className="dish-table-pay-sheet"
          aria-labelledby="dish-table-pay-sheet-title"
          onCancel={(event) => {
            event.preventDefault();
            setSheetOpen(false);
          }}
          onClick={(event) => {
            if (event.target === event.currentTarget) setSheetOpen(false);
          }}
        >
          <div className="dish-table-pay-sheet-body">
            <span className="dish-table-pay-sheet-grab" aria-hidden="true" />
            <header>
              <h2 id="dish-table-pay-sheet-title">{t("Оплатить через")}</h2>
              <button type="button" aria-label={t("Закрыть")} onClick={() => setSheetOpen(false)}>
                <X size={20} aria-hidden="true" />
              </button>
            </header>
            <fieldset className="dish-table-methods-list">
              <legend className="dish-table-sheet-legend">{t("Способ оплаты")}</legend>
              {tablePaymentMethods.map(({ id, label, hint }) => (
                <label key={id} className={method === id ? "selected" : ""}>
                  <input
                    type="radio"
                    name="table-payment-method"
                    value={id}
                    checked={method === id}
                    onChange={() => pick(id)}
                  />
                  <span className={`dish-table-method-icon method-${id}`}>
                    <MethodBadge id={id} />
                  </span>
                  <span className="dish-table-method-copy">
                    <strong>{t(label)}</strong>
                    <small>{t(hint)}</small>
                  </span>
                  <span className="dish-table-method-radio" aria-hidden="true" />
                </label>
              ))}
            </fieldset>
            <p className="dish-table-pay-secure">
              <Lock size={15} aria-hidden="true" />
              {t("Платежи зашифрованы и защищены")}
            </p>
          </div>
        </dialog>
      )}
    </div>
  );
}
