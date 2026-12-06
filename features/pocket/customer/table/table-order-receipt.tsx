"use client";

import { useId, useState, type ReactNode, type Ref } from "react";
import {
  Check,
  CheckCircle2,
  ChefHat,
  ChevronUp,
  Clock3,
  ConciergeBell,
  ReceiptText,
  Send,
  X,
} from "lucide-react";
import type { TableOrder } from "../../../../lib/table-orders-api";
import { localeTags, useI18n } from "../../i18n";
import { VisitReceipt } from "./visit-receipt";
import { TipBreakdown } from "../tip-picker";

// The waiter takes the order new -> preparing -> served -> completed (no accepted or ready step).
export const statusLabels: Record<string, string> = {
  new: "Заказ отправлен",
  preparing: "Готовится",
  served: "Подано",
  completed: "Завершен",
  cancelled: "Отменен",
};

const trackSteps = [
  { status: "new", label: "Отправлен", icon: Send },
  { status: "preparing", label: "Готовится", icon: ChefHat },
  { status: "served", label: "Подано", icon: ConciergeBell },
  { status: "completed", label: "Завершен", icon: CheckCircle2 },
];
const trackCopy: Record<string, [string, string]> = {
  new: ["Заказ отправлен в заведение", "Ждём подтверждения от заведения"],
  preparing: ["Ваш заказ готовится", "Обычно это занимает 15–20 минут"],
  served: ["Заказ подан", "Приятного аппетита!"],
  completed: ["Заказ завершён", "Спасибо, что выбрали нас!"],
  cancelled: ["Заказ отменён", "Обратитесь к сотруднику заведения"],
};

const timelineLabels: Record<string, string> = {
  new: "Заказ отправлен",
  preparing: "Готовится на кухне",
  served: "Подано",
  completed: "Заказ завершён",
};

export type ReceiptVenue = { name: string; address?: string; logoURL?: string };

// Sidebar (variant "sent") shows a compact confirmation; history ("details") shows tracking
// with the receipt in a drawer pulled up from the bottom.
export function TableOrderReceipt({
  order,
  titleRef,
  variant = "sent",
  venue,
  action,
  onTrack,
  onBack,
}: {
  order: TableOrder;
  titleRef?: Ref<HTMLHeadingElement>;
  variant?: "sent" | "details";
  venue?: ReceiptVenue;
  // Pinned under the receipt drawer in the history details (e.g. «Повторить заказ»).
  action?: ReactNode;
  // Sent confirmation buttons: open this order's tracking, return to the menu.
  onTrack?: () => void;
  onBack?: () => void;
}) {
  const { locale, t } = useI18n();
  const receiptID = useId();
  const [receiptOpen, setReceiptOpen] = useState(false);
  const [visitOpen, setVisitOpen] = useState(false);
  const money = (amount: number) =>
    new Intl.NumberFormat(localeTags[locale], {
      style: "currency",
      currency: order.currency,
    }).format(amount / 100);
  const cancelled = order.status === "cancelled";
  const subtotal =
    order.subtotal_minor ??
    order.items.reduce((sum, item) => sum + item.unit_price_minor * item.quantity, 0);
  const lines = order.items.map((item, index) => (
    <li key={index}>
      <span>
        {item.name} <small>× {item.quantity}</small>
      </span>
      <strong>{money(item.unit_price_minor * item.quantity)}</strong>
    </li>
  ));

  if (variant === "sent") {
    const help =
      order.status === "new"
        ? t("Официант уже получил его. Вы можете добавить блюда в любое время.")
        : t((trackCopy[order.status] ?? trackCopy.new)[1]);
    return (
      <section className="venue-table-order-result sent" aria-label={t("Чек заказа")}>
        <div className={`venue-table-sent-hero ${cancelled ? "cancelled" : ""}`} role="status">
          <span className="venue-table-sent-icon" aria-hidden="true">
            {cancelled ? <X size={30} /> : <Check size={32} strokeWidth={2.5} />}
          </span>
          <h3 ref={titleRef} tabIndex={-1}>
            {t(statusLabels[order.status] ?? "Заказ отправлен")}
          </h3>
          <p>{help}</p>
          <div className="venue-table-sent-chips">
            <span>№{order.number}</span>
          </div>
        </div>
        <div className="venue-table-sent-card">
          <ul>{lines}</ul>
          <TipBreakdown subtotal={subtotal} tip={order.tip_minor ?? 0} currency={order.currency} />
          <div className="venue-table-receipt-total">
            <span>{t("Итого")}</span>
            <strong>{money(order.total_minor)}</strong>
          </div>
        </div>
        {order.notes && (
          <div className="venue-table-order-result-notes">
            <strong>{t("Комментарий к заказу")}</strong>
            <p>{order.notes}</p>
          </div>
        )}
        {(onTrack || onBack) && (
          <div className="venue-table-sent-actions">
            {onTrack && (
              <button type="button" className="button primary" onClick={onTrack}>
                <Clock3 size={20} aria-hidden="true" />
                {t("Отследить заказ")}
              </button>
            )}
            {onBack && (
              <button type="button" className="button secondary" onClick={onBack}>
                {t("Вернуться в меню")}
              </button>
            )}
          </div>
        )}
      </section>
    );
  }

  const stepIndex = Math.max(
    0,
    trackSteps.findIndex((step) => step.status === order.status),
  );
  const done = order.status === "completed";
  const [trackTitle] = trackCopy[order.status] ?? trackCopy.new;
  const created = new Date(order.created_at);
  const time = new Intl.DateTimeFormat(localeTags[locale], {
    hour: "2-digit",
    minute: "2-digit",
  }).format(created);
  const count = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const table = t("Стол {number}", { number: order.table_identifier });
  return (
    <section
      className={`venue-table-order-result details ${receiptOpen ? "receipt-open" : ""} ${action ? "has-action" : ""}`}
      aria-label={t("Чек заказа")}
    >
      <div
        className={`venue-order-hero ${cancelled ? "cancelled" : ""} ${done ? "done" : ""}`}
        role="status"
      >
        <strong ref={titleRef} tabIndex={-1}>
          {t(trackTitle)}
        </strong>
        <span>
          {table} · {orderDate(created, locale, t)}
        </span>
      </div>
      {!cancelled && (
        <ol className="venue-order-timeline">
          {trackSteps.map((step, index) => {
            const passed = done || index < stepIndex;
            const current = !done && index === stepIndex;
            const Icon = passed ? Check : step.icon;
            const meta = current ? trackCopy[step.status]?.[1] : index === 0 ? time : "";
            return (
              <li
                key={step.status}
                className={`${passed ? "passed" : ""} ${current ? "current" : ""}`}
                aria-current={current ? "step" : undefined}
              >
                <span className="venue-order-timeline-dot" aria-hidden="true">
                  {current && <span className="venue-order-timeline-ring" />}
                  <span className="venue-order-timeline-disc">
                    <Icon size={20} />
                  </span>
                </span>
                <span className="venue-order-timeline-copy">
                  <span>{t(timelineLabels[step.status])}</span>
                  {meta && (
                    <small>
                      <Clock3 size={14} aria-hidden="true" />
                      {current ? t(meta) : meta}
                    </small>
                  )}
                </span>
              </li>
            );
          })}
        </ol>
      )}
      <div
        className="venue-order-receipt-scrim"
        aria-hidden="true"
        onClick={() => setReceiptOpen(false)}
      />
      <div className="venue-order-receipt-drawer">
        <button
          type="button"
          className="venue-order-receipt-toggle"
          aria-expanded={receiptOpen}
          aria-controls={receiptID}
          onClick={() => setReceiptOpen((open) => !open)}
        >
          <span className="venue-order-receipt-handle" aria-hidden="true" />
          <span className="venue-order-receipt-summary">
            <span className="venue-order-receipt-icon" aria-hidden="true">
              <ReceiptText size={20} />
            </span>
            <span>
              <strong>{t("Чек")}</strong>
              <small>
                {t(itemsLabel(count))} · {table}
              </small>
            </span>
            <b>{money(order.total_minor)}</b>
            <ChevronUp size={20} aria-hidden="true" />
          </span>
        </button>
        <div className="venue-order-receipt-scroll" id={receiptID} inert={!receiptOpen}>
          <div className="venue-order-receipt-card">
            <div className="venue-table-receipt-paper">
              {venue && (
                <>
                  <div className="venue-table-receipt-venue">
                    <span
                      className="venue-table-receipt-logo"
                      style={
                        venue.logoURL
                          ? { backgroundImage: `url(${JSON.stringify(venue.logoURL)})` }
                          : undefined
                      }
                      aria-hidden="true"
                    />
                    <strong>{venue.name}</strong>
                    {venue.address && <span>{venue.address}</span>}
                  </div>
                  <hr />
                </>
              )}
              <dl className="venue-table-receipt-meta">
                <div>
                  <dt>{t("Заказ")}</dt>
                  <dd>№ {order.number}</dd>
                </div>
                <div>
                  <dt>{t("Дата")}</dt>
                  <dd>
                    <time dateTime={order.created_at}>
                      {new Intl.DateTimeFormat(localeTags[locale], {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      }).format(new Date(order.created_at))}
                    </time>
                  </dd>
                </div>
                <div>
                  <dt>{t("Стол")}</dt>
                  <dd>{t("Стол {number}", { number: order.table_identifier })}</dd>
                </div>
              </dl>
              <hr />
              <ul>{lines}</ul>
              <TipBreakdown
                subtotal={subtotal}
                tip={order.tip_minor ?? 0}
                currency={order.currency}
              />
              <hr />
              <div className="venue-table-receipt-total">
                <span>{t("Итого")}</span>
                <strong>{money(order.total_minor)}</strong>
              </div>
              <p className="venue-table-receipt-payment">
                {t(order.receipt_bill_id ? "Оплачено" : "Оплата в заведении")}
              </p>
              {order.receipt_bill_id && (
                <button
                  className="venue-visit-receipt-button"
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => setVisitOpen(true)}
                >
                  <ReceiptText size={18} aria-hidden="true" />
                  {t("Чек визита")}
                </button>
              )}
              {order.receipt_bill_id && visitOpen && (
                <VisitReceipt billID={order.receipt_bill_id} onClose={() => setVisitOpen(false)} />
              )}
              {order.notes && (
                <div className="venue-table-order-result-notes">
                  <strong>{t("Комментарий к заказу")}</strong>
                  <p>{order.notes}</p>
                </div>
              )}
            </div>
            <div className="venue-table-receipt-edge" aria-hidden="true" />
          </div>
        </div>
        {action && <div className="venue-order-receipt-action">{action}</div>}
      </div>
    </section>
  );
}

// "1 позиция", "2 позиции", "5 позиций": the i18n pattern translates all three forms.
export const itemsLabel = (count: number) => {
  const tens = count % 100;
  const ones = count % 10;
  const word =
    tens >= 11 && tens <= 14
      ? "позиций"
      : ones === 1
        ? "позиция"
        : ones >= 2 && ones <= 4
          ? "позиции"
          : "позиций";
  return `${count} ${word}`;
};

// "Сегодня, 12:05" for today's orders, "11 нояб., 19:42" otherwise.
export const orderDate = (
  date: Date,
  locale: keyof typeof localeTags,
  t: (source: string) => string,
) => {
  const tag = localeTags[locale];
  const time = new Intl.DateTimeFormat(tag, { hour: "2-digit", minute: "2-digit" }).format(date);
  const today = new Date();
  if (date.toDateString() === today.toDateString()) return `${t("Сегодня")}, ${time}`;
  return `${new Intl.DateTimeFormat(tag, { day: "numeric", month: "short" }).format(date)}, ${time}`;
};
