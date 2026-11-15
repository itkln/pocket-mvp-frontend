"use client";

import { Pencil, ShoppingBag, UserRound } from "lucide-react";
import type { PublicMenuItem } from "../../../../lib/public-catalog-api";
import { useI18n } from "../../i18n";
import { dishesLabel } from "./booking-dates";
import { BookingSummary } from "./booking-summary";

type CheckoutLine = { id: string; quantity: number; item?: PublicMenuItem };

// Last booking step, shared by the desktop drawer and the mobile sheet: the visit,
// the pre-ordered dishes, the guest's contacts and how the pre-order is paid.
export function BookingCheckout({
  venueName,
  venueAddress,
  date,
  time,
  guests,
  lines,
  totalLabel,
  formatLine,
  name,
  phone,
  email,
  notes,
  onEdit,
}: {
  venueName: string;
  venueAddress?: string;
  date: string;
  time: string;
  guests: number;
  lines: CheckoutLine[];
  totalLabel: string;
  formatLine: (item: PublicMenuItem, quantity: number) => string;
  name: string;
  phone: string;
  email: string;
  notes: string;
  onEdit: () => void;
}) {
  const { locale, t } = useI18n();
  const count = lines.reduce((sum, { quantity }) => sum + quantity, 0);
  return (
    <>
      <BookingSummary
        venueName={venueName}
        venueAddress={venueAddress}
        date={date}
        time={time}
        guests={guests}
        onEdit={onEdit}
      />
      <section className="booking-checkout-preorder" aria-labelledby="booking-checkout-preorder">
        <div className="booking-checkout-heading">
          <h3 id="booking-checkout-preorder">{t("Ваш предзаказ")}</h3>
          <span>{dishesLabel(t, count, locale)}</span>
        </div>
        <div className="desktop-booking-review-items">
          {lines.map(({ id, quantity, item }) => (
            <article key={id}>
              {item?.image_url ? (
                <div
                  className="desktop-booking-item-image"
                  role="img"
                  aria-label={item.name}
                  style={{ backgroundImage: `url(${JSON.stringify(item.image_url)})` }}
                />
              ) : (
                <div className="desktop-booking-item-image placeholder">
                  <ShoppingBag size={20} aria-hidden="true" />
                </div>
              )}
              <div className="booking-checkout-item-copy">
                <span>{item?.name ?? t("Блюдо недоступно")}</span>
                {item && <strong>{formatLine(item, quantity)}</strong>}
              </div>
              <span className="booking-checkout-item-quantity">× {quantity}</span>
            </article>
          ))}
        </div>
        <div className="desktop-booking-total">
          <span>{t("Итого к оплате")}</span>
          <strong>{totalLabel}</strong>
        </div>
      </section>
      <div className="desktop-booking-account">
        <h3>{t("Контакты")}</h3>
        <div className="desktop-booking-contact-card">
          <span className="desktop-booking-contact-avatar">
            <UserRound size={18} aria-hidden="true" />
          </span>
          <div>
            <strong>{name.trim()}</strong>
            <span>{[phone.trim(), email.trim()].filter(Boolean).join(" · ")}</span>
          </div>
          <button type="button" aria-label={t("Изменить контакты")} onClick={onEdit}>
            <Pencil size={16} aria-hidden="true" />
          </button>
        </div>
      </div>
      {notes && (
        <div className="desktop-booking-notes">
          <h3>{t("Комментарий к ресторану")}</h3>
          <p>{notes}</p>
        </div>
      )}
      <section className="desktop-booking-payment desktop-booking-payment-section">
        <h3>{t("Оплата")}</h3>
        <div className="desktop-booking-payment-choice">
          <div>
            <strong>{t("Оплата в заведении")}</strong>
            <p>{t("Онлайн-оплата пока недоступна. Предзаказ сохранится вместе с бронью.")}</p>
          </div>
        </div>
      </section>
    </>
  );
}
