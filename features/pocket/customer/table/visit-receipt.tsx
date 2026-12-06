"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, Download, Printer, X } from "lucide-react";
import { APIError } from "../../../../lib/api-client";
import { getTableReceipt, type TableReceipt } from "../../../../lib/table-orders-api";
import { localeTags, useI18n } from "../../i18n";
import styles from "./visit-receipt.module.css";

const methods: Record<string, string> = { cash: "Наличными", card: "Картой" };

// The receipt of a settled visit, in a dialog of its own right under <body> so that it prints alone.
export function VisitReceipt({ billID, onClose }: { billID: string; onClose: () => void }) {
  const { t } = useI18n();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [receipt, setReceipt] = useState<TableReceipt>();
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);
  useEffect(() => {
    const controller = new AbortController();
    void getTableReceipt(billID, controller.signal)
      .then((loaded) => {
        if (!controller.signal.aborted) setReceipt(loaded);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setError(
          error instanceof APIError && error.code === "not_found" ? "not_found" : "unavailable",
        );
      });
    return () => controller.abort();
  }, [billID, retry]);
  return createPortal(
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-label={t("Чек визита")}
      onCancel={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onClose();
      }}
      onClick={(event) => {
        event.stopPropagation();
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <header className={styles.bar}>
        <h2>{t("Чек визита")}</h2>
        <div>
          {receipt && (
            <button
              type="button"
              aria-label={t("Распечатать или сохранить")}
              onClick={() => window.print()}
            >
              <Printer size={20} aria-hidden="true" />
            </button>
          )}
          <button type="button" aria-label={t("Закрыть")} onClick={onClose}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>
      </header>
      {receipt ? (
        <>
          <ReceiptPaper receipt={receipt} />
          <footer className={styles.footer}>
            <button type="button" onClick={() => window.print()}>
              <Download size={18} aria-hidden="true" />
              {t("Сохранить как PDF")}
            </button>
          </footer>
        </>
      ) : (
        <div className={styles.state} role={error ? "alert" : "status"}>
          <p>
            {t(
              error === "not_found"
                ? "Чек виден только с телефона или аккаунта, с которого сделан заказ. Если вы заказывали из аккаунта, войдите в него."
                : error
                  ? "Не удалось загрузить чек. Попробуйте ещё раз."
                  : "Загружаем чек...",
            )}
          </p>
          {error === "unavailable" && (
            <button
              className="button secondary"
              type="button"
              onClick={() => {
                setError("");
                setRetry((value) => value + 1);
              }}
            >
              {t("Повторить")}
            </button>
          )}
        </div>
      )}
    </dialog>,
    document.body,
  );
}

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => [...word][0].toUpperCase())
    .join("");

function ReceiptPaper({ receipt }: { receipt: TableReceipt }) {
  const { locale, t } = useI18n();
  const money = (amount: number) =>
    new Intl.NumberFormat(localeTags[locale], {
      style: "currency",
      currency: receipt.currency,
    }).format(amount / 100);
  const date = (value: string) =>
    new Intl.DateTimeFormat(localeTags[locale], {
      day: "numeric",
      month: "short",
      year: new Date(value).getFullYear() === new Date().getFullYear() ? undefined : "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: receipt.timezone,
    }).format(new Date(value));
  const { seller } = receipt;
  const extras = (
    [
      ["Чаевые", receipt.tip_minor],
      ["Налог", receipt.tax_minor],
      ["Сервисный сбор", receipt.service_fee_minor],
    ] as const
  ).filter(([, amount]) => amount !== 0);
  return (
    <article className={styles.paper}>
      <section className={styles.venue}>
        <span className={styles.logo} aria-hidden="true">
          {initials(receipt.venue_name)}
        </span>
        <strong>{receipt.venue_name}</strong>
        <p className={styles.muted}>{receipt.venue_address}</p>
        <span className={styles.badge}>
          <Check size={15} strokeWidth={2.6} aria-hidden="true" />
          {t("Оплачено")}
        </span>
      </section>
      <section>
        <dl>
          <div>
            <dt>{t("Номер чека")}</dt>
            <dd>{receipt.number}</dd>
          </div>
          <div>
            <dt>{t("Стол")}</dt>
            <dd>{receipt.table_identifier}</dd>
          </div>
          <div>
            <dt>{t("Счёт открыт")}</dt>
            <dd>{date(receipt.opened_at)}</dd>
          </div>
          <div>
            <dt>{t("Оплачено")}</dt>
            <dd>{date(receipt.paid_at)}</dd>
          </div>
        </dl>
      </section>
      <section>
        <ul>
          {receipt.items.map((item, index) => (
            <li key={index}>
              <span>
                {item.name}
                <small>
                  {item.quantity} × {money(item.unit_price_minor)}
                </small>
              </span>
              <span>{money(item.total_minor)}</span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <dl>
          {extras.length > 0 && (
            <div>
              <dt>{t("Блюда")}</dt>
              <dd>{money(receipt.subtotal_minor)}</dd>
            </div>
          )}
          {extras.map(([label, amount]) => (
            <div key={label}>
              <dt>{t(label)}</dt>
              <dd>{money(amount)}</dd>
            </div>
          ))}
          <div className={styles.total}>
            <dt>{t("Итого")}</dt>
            <dd>{money(receipt.total_minor)}</dd>
          </div>
          <div>
            <dt>{t("Способ оплаты")}</dt>
            <dd>{t(methods[receipt.method] ?? "Оплата в заведении")}</dd>
          </div>
        </dl>
      </section>
      {seller && (
        <section className={styles.seller}>
          <h3>{t("Продавец")}</h3>
          <p>{seller.name}</p>
          <p>{seller.address}</p>
          <p>IČO: {seller.ico}</p>
          <p>DIČ: {seller.dic}</p>
          {seller.ic_dph && <p>IČ DPH: {seller.ic_dph}</p>}
        </section>
      )}
      <section>
        <p className={styles.note}>
          {t("Не является налоговым документом. Фискальный чек выдаёт заведение.")}
        </p>
      </section>
    </article>
  );
}
