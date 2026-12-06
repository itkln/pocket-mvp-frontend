"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Clock3,
  HandCoins,
  History,
  Info,
  Menu,
  ReceiptText,
  RefreshCw,
  Star,
  Utensils,
  WifiOff,
  X,
} from "lucide-react";
import { APIError } from "../../../lib/api-client";
import {
  getPublicVenue,
  getPublicVenueMenu,
  type PublicMenuCategory,
  type PublicVenue,
} from "../../../lib/public-catalog-api";
import {
  callTableStaff,
  getTableBill,
  resolveTableQR,
  type TableBill,
  type TableContext,
} from "../../../lib/table-orders-api";
import { useI18n } from "../i18n";
import type { Locale } from "../locales";
import { LocaleFlag } from "./locale-flag";
import { VenueLogo } from "../venue-logo";
import { TablePaymentMethods } from "./table-payment-methods";
import { BillPaid, type ClosedBill } from "./table/bill-paid";
import { BillTip } from "./table/bill-tip";
import { TableInfoPanel } from "./table/table-info-panel";
import { useTableOrderHistory } from "./table/use-table-order-history";
import { useVenueReviews } from "./venue/use-public-venue";
import { VenueReviewsDialog } from "./venue/venue-reviews-dialog";
import { tipAmount, tipSelection, type TipDraft, type TipSelection } from "../../../lib/gratuity";

const noop = () => {};
const qrError = (error: unknown) =>
  error instanceof APIError && error.code === "qr_invalid"
    ? "QR-код недействителен. Попросите сотрудника заведения показать новый код."
    : "Не удалось открыть стол. Попробуйте ещё раз.";

export function TableEntry({
  token,
  basePath,
  billPage = false,
  signedIn = false,
  onSettings,
  onHistory,
}: {
  token: string;
  basePath: string;
  billPage?: boolean;
  signedIn?: boolean;
  onSettings: (page: "menu" | "language") => void;
  onHistory: () => void;
}) {
  const { locale, t } = useI18n();
  const [context, setContext] = useState<{ table: TableContext; venue: PublicVenue }>();
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  // The guest's orders at this venue, counted on the History tile.
  const history = useTableOrderHistory(
    signedIn && !billPage ? context?.table.venue_id : undefined,
    false,
    noop,
  );
  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const table = await resolveTableQR(token, controller.signal);
        const venue = await getPublicVenue(table.venue_id, controller.signal);
        if (!controller.signal.aborted) setContext({ table, venue });
      } catch (error) {
        if (!controller.signal.aborted) setError(qrError(error));
      }
    };
    void load();
    return () => controller.abort();
  }, [token, retry]);
  // `back` only while the bill page has nothing else to go back with (loading or failed).
  const toolbar = (back: boolean) => (
    <nav className="dish-table-toolbar" aria-label={t("Навигация")}>
      {back ? (
        <Link className="dish-table-tool" href={basePath} aria-label={t("Назад к столу")}>
          <ArrowLeft size={22} />
        </Link>
      ) : (
        <button
          className="dish-table-tool"
          type="button"
          aria-label={t("Настройки меню")}
          aria-haspopup="dialog"
          onClick={() => onSettings("menu")}
        >
          <Menu size={22} />
        </button>
      )}
      <button
        className="dish-table-tool dish-table-language"
        type="button"
        aria-label={t("Язык интерфейса")}
        aria-haspopup="dialog"
        onClick={() => onSettings("language")}
      >
        <LocaleFlag locale={locale} size={22} />
      </button>
    </nav>
  );
  if (error || !context)
    return (
      <section className="dish-table-state">
        {toolbar(billPage)}
        <div className="dish-catalog-status" role={error ? "alert" : "status"}>
          {error ? (
            <>
              <ReceiptText size={36} />
              <h1>{t("Не удалось открыть стол")}</h1>
              <p>{t(error)}</p>
              <button
                className="button primary"
                type="button"
                onClick={() => {
                  setError("");
                  setRetry((value) => value + 1);
                }}
              >
                {t("Повторить")}
              </button>
            </>
          ) : (
            t("Открываем ваш стол...")
          )}
        </div>
      </section>
    );
  const { table, venue } = context;
  const home = (
    <article
      className={`dish-table-home ${billPage ? "behind-bill" : ""}`}
      aria-labelledby="dish-table-name"
      inert={billPage}
    >
      <div className={`dish-table-hero ${venue.image_url ? "has-photo" : ""}`}>
        {venue.image_url && (
          <Image
            className="dish-table-cover"
            src={venue.image_url}
            alt=""
            fill
            unoptimized
            priority
            sizes="(max-width: 760px) 100vw, 960px"
          />
        )}
        <div className="dish-table-shade" />
        {toolbar(false)}
        <div className="dish-table-identity">
          <VenueLogo venueID={venue.id} name={venue.name} imageURL={venue.logo_url} />
          <p className="dish-table-eyebrow">{t("Добро пожаловать")}</p>
          <h1 id="dish-table-name">{venue.name}</h1>
          <span className="dish-table-number">
            <Utensils size={17} aria-hidden="true" />
            {t("Стол {number}", { number: table.table_identifier })}
          </span>
          {/* Phones show the table with the address under the name. */}
          <span className="dish-table-place">
            <Utensils size={15} aria-hidden="true" />
            {[t("Стол {number}", { number: table.table_identifier }), venue.address]
              .filter(Boolean)
              .join(" · ")}
            {/* Computers add the city. */}
            {venue.city && <span className="dish-table-place-city">&nbsp;· {venue.city}</span>}
          </span>
        </div>
      </div>
      <div className="dish-table-actions">
        <TableBillSummary token={token} idle={billPage} payHref={`${basePath}/bill`} />
        <div className="dish-table-tiles">
          <Link className="dish-table-action secondary" href={`${basePath}/menu`}>
            <span className="dish-table-action-icon tone-order">
              <Utensils size={22} aria-hidden="true" />
            </span>
            <strong>{t("Заказать за стол")}</strong>
            <ArrowRight size={22} aria-hidden="true" />
          </Link>
          <button
            className="dish-table-action secondary"
            type="button"
            aria-haspopup="dialog"
            onClick={() => onHistory()}
          >
            <span className="dish-table-action-icon tone-history">
              <History size={22} aria-hidden="true" />
            </span>
            <strong>{t("История заказов")}</strong>
            {signedIn && history.orders.length > 0 && (
              <small>{orderCount(t, history.orders.length, locale, Boolean(history.cursor))}</small>
            )}
            <ArrowRight size={22} aria-hidden="true" />
          </button>
        </div>
        <TableVenueBlock venue={venue} />
        <div className="dish-table-brand">
          <Image src="/logo.svg" width={22} height={22} alt="" />
          <span>Pocket Dish</span>
        </div>
      </div>
    </article>
  );
  if (!billPage) return home;
  // On desktop the bill slides in over the table home, as a side panel; on phones it is a page.
  return (
    <>
      {home}
      <Link className="dish-table-bill-scrim" href={basePath} aria-hidden="true" tabIndex={-1} />
      <article className="dish-table-bill">
        <CurrentTableBill
          token={token}
          basePath={basePath}
          venueID={table.venue_id}
          tableIdentifier={table.table_identifier}
        />
      </article>
    </>
  );
}

// The Reviews tile (rating and count, opens the reviews) and the Information tile (hours,
// address, contacts).
function TableVenueBlock({ venue }: { venue: PublicVenue }) {
  const { locale, t } = useI18n();
  const infoRef = useRef<HTMLButtonElement>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const closeInfo = useCallback(() => setInfoOpen(false), []);
  const [reviewsOpen, setReviewsOpen] = useState(false);
  const closeReviews = useCallback(() => setReviewsOpen(false), []);
  const { reviewsState, resetReviews, retryReviews } = useVenueReviews(venue.id, reviewsOpen);
  // The dialogs sit outside the tiles so the tile styles do not reach their buttons.
  return (
    <>
      <section className="dish-table-venue" aria-label={venue.name}>
        <button
          type="button"
          onClick={() => {
            resetReviews();
            setReviewsOpen(true);
          }}
        >
          <strong>{t("Отзывы")}</strong>
          <small>
            {venue.review_count > 0 ? (
              <>
                ★ {venue.rating.toFixed(1)} ·{" "}
                <span className="dish-table-narrow">{venue.review_count}</span>
                <span className="dish-table-wide">
                  {reviewCount(t, venue.review_count, locale)}
                </span>
              </>
            ) : (
              t("Пока нет отзывов")
            )}
          </small>
          <span className="dish-table-3d tone-star" aria-hidden="true">
            <Star fill="currentColor" />
          </span>
        </button>
        <div>
          <button
            ref={infoRef}
            type="button"
            aria-haspopup="dialog"
            aria-expanded={infoOpen}
            onClick={() => setInfoOpen((value) => !value)}
          >
            <strong>{t("Информация")}</strong>
            <span className="dish-table-3d tone-info" aria-hidden="true">
              <Info />
            </span>
          </button>
        </div>
      </section>
      {infoOpen && <TableInfoPanel venue={venue} triggerRef={infoRef} onClose={closeInfo} />}
      {reviewsOpen && (
        <VenueReviewsDialog
          venue={venue}
          reviews={reviewsState}
          onRetry={retryReviews}
          onClose={closeReviews}
        />
      )}
    </>
  );
}

// The table's running total on the welcome screen: the same server bill as the bill page (a
// read that opens nothing), refreshed every 15 seconds and when the guest comes back to the tab.
// `idle` while the bill page is open over the home: it is hidden there and fetches nothing.
// On phones the summary carries the Pay button; computers show Pay as its own tile.
function TableBillSummary({
  token,
  idle,
  payHref,
}: {
  token: string;
  idle: boolean;
  payHref: string;
}) {
  const { locale, t } = useI18n();
  const [bill, setBill] = useState<TableBill | null>();
  const [updatedAt, setUpdatedAt] = useState<Date>();
  useEffect(() => {
    if (idle) return;
    const controller = new AbortController();
    const refresh = () => {
      if (document.visibilityState === "hidden") return;
      getTableBill(token, controller.signal)
        .then((result) => {
          if (controller.signal.aborted) return;
          setBill(result);
          setUpdatedAt(new Date());
        })
        .catch(() => undefined);
    };
    refresh();
    const timer = window.setInterval(refresh, 15000);
    document.addEventListener("visibilitychange", refresh);
    window.addEventListener("online", refresh);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("online", refresh);
    };
  }, [token, idle]);
  const count = bill?.items.reduce((sum, item) => sum + item.quantity, 0) ?? 0;
  const clock = (value: Date) =>
    new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" }).format(value);
  return (
    <section
      className="dish-table-summary"
      aria-label={t("Общий счёт")}
      aria-live="polite"
      aria-hidden={idle || undefined}
    >
      <div>
        <span>{t("Общий счёт")}</span>
        {/* Phones: «Общий счёт · 3 блюда» over the amount. */}
        <span className="dish-table-summary-label">
          {[t("Общий счёт"), count > 0 ? dishCount(t, count, locale) : ""]
            .filter(Boolean)
            .join(" · ")}
          {/* Computers add when it was refreshed. */}
          {updatedAt && (
            <span className="dish-table-wide">
              {" · "}
              {t("обновлено в {time}", { time: clock(updatedAt) })}
            </span>
          )}
        </span>
        <b className={bill === undefined || count ? "" : "empty"}>
          {bill === undefined
            ? "—"
            : bill && count
              ? new Intl.NumberFormat(locale, {
                  style: "currency",
                  currency: bill.currency,
                }).format(bill.total_minor / 100)
              : t("Пока нет заказов")}
        </b>
      </div>
      {updatedAt && (
        <small>
          {count > 0 && <span>{dishCount(t, count, locale)}</span>}
          {/* Phones show the time alone next to Pay; computers say «обновлено в». */}
          <span className="dish-table-summary-updated">
            {t("обновлено в {time}", { time: clock(updatedAt) })}
          </span>
          <span className="dish-table-summary-time">{clock(updatedAt)}</span>
        </small>
      )}
      <Link className="dish-table-summary-pay" href={payHref}>
        {/* «Оплатить» on phones, «Оплатить счёт» on computers. */}
        <span className="dish-table-narrow">{t("Оплатить")}</span>
        <span className="dish-table-wide">{t("Оплатить счёт")}</span>
        <ArrowRight size={18} aria-hidden="true" />
      </Link>
      <span className="dish-table-3d tone-bill" aria-hidden="true">
        <ReceiptText />
      </span>
    </section>
  );
}

// "3 блюда" with the plural form of the interface language.
const dishCount = (t: ReturnType<typeof useI18n>["t"], count: number, locale: Locale) => {
  const form = new Intl.PluralRules(locale === "ua" ? "uk" : locale).select(count);
  const key = form === "one" ? "{count} блюдо" : form === "few" ? "{count} блюда" : "{count} блюд";
  return t(key, { count });
};

// "4 отзыва" with the plural form of the interface language.
const reviewCount = (t: ReturnType<typeof useI18n>["t"], count: number, locale: Locale) => {
  const form = new Intl.PluralRules(locale === "ua" ? "uk" : locale).select(count);
  const key =
    form === "one" ? "{count} отзыв" : form === "few" ? "{count} отзыва" : "{count} отзывов";
  return t(key, { count });
};

// "3 заказа" with the plural form of the interface language; "30+ заказов" when more pages exist.
const orderCount = (
  t: ReturnType<typeof useI18n>["t"],
  count: number,
  locale: Locale,
  more: boolean,
) => {
  const form = new Intl.PluralRules(locale === "ua" ? "uk" : locale).select(count);
  const key = more
    ? "{count} заказов"
    : form === "one"
      ? "{count} заказ"
      : form === "few"
        ? "{count} заказа"
        : "{count} заказов";
  return t(key, { count: more ? `${count}+` : count });
};

// The same dish at the same price, ordered several times, is one line. A line whose total is not
// price × quantity stays on its own.
const billLines = (items: TableBill["items"]) => {
  const lines: TableBill["items"] = [];
  const merged = new Map<string, TableBill["items"][number]>();
  for (const item of items) {
    const key = JSON.stringify([item.menu_item_id ?? "", item.name, item.unit_price_minor]);
    const plain = item.total_minor === item.unit_price_minor * item.quantity;
    const line = plain ? merged.get(key) : undefined;
    if (line) {
      line.quantity += item.quantity;
      line.total_minor += item.total_minor;
      continue;
    }
    const copy = { ...item };
    if (plain) merged.set(key, copy);
    lines.push(copy);
  }
  return lines;
};

// An empty custom field means no tip; an unreadable amount is undefined (the pay button is off).
const tipToSend = (draft: TipDraft): TipSelection | undefined =>
  draft.mode === "custom" && !draft.value.trim()
    ? { mode: "none" }
    : (tipSelection(draft) ?? undefined);
const refreshError = "Не удалось обновить счёт. Проверьте подключение к интернету.";
const callFailed = "Не удалось вызвать сотрудника. Проверьте подключение и попробуйте ещё раз.";

// The table's shared bill for the current visit: every guest's orders, totals from the server.
// It refreshes on its own and when the guest comes back to the page; a failed refresh keeps the
// last bill on screen with a retry. Payment goes through the staff until online payment exists.
function CurrentTableBill({
  token,
  basePath,
  venueID,
  tableIdentifier,
}: {
  token: string;
  basePath: string;
  venueID: string;
  tableIdentifier: string;
}) {
  const { locale, t } = useI18n();
  // Dish photos for the bill rows; without them the rows keep a neutral placeholder.
  const [menu, setMenu] = useState<PublicMenuCategory[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    void getPublicVenueMenu(venueID, controller.signal)
      .then((loaded) => {
        if (!controller.signal.aborted) setMenu(loaded);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [venueID]);
  const images = useMemo(
    () =>
      new Map(menu.flatMap((category) => category.items.map((item) => [item.id, item.image_url]))),
    [menu],
  );
  const [bill, setBill] = useState<TableBill | null>();
  // The visit closed while the guest watched; `called` if they had called the staff to settle.
  const [closed, setClosed] = useState<ClosedBill | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [updatedAt, setUpdatedAt] = useState<Date>();
  const [calling, setCalling] = useState(false);
  const [callError, setCallError] = useState("");
  const [reload, setReload] = useState(0);
  // Sent with the staff call; from then on the server's bill includes it.
  const [tipDraft, setTipDraft] = useState<TipDraft>({ mode: "none" });
  const refreshRef = useRef<() => void>(() => {});
  const billRef = useRef<TableBill | null>(undefined);
  useEffect(() => {
    const controller = new AbortController();
    let refreshing = false;
    const refresh = async () => {
      if (refreshing) return;
      refreshing = true;
      setLoading(true);
      try {
        const result = await getTableBill(token, controller.signal);
        if (controller.signal.aborted) return;
        // The visit was settled while the guest watched: say so instead of a blank bill.
        const previous = billRef.current;
        if (previous?.items.length && (!result || result.id !== previous.id))
          setClosed({
            id: previous.id,
            currency: previous.currency,
            called: Boolean(previous.payment_requested_at),
          });
        if (result?.items.length) setClosed(null);
        billRef.current = result;
        setBill(result);
        setUpdatedAt(new Date());
        setError("");
      } catch (error) {
        if (controller.signal.aborted) return;
        if (error instanceof APIError && error.code === "qr_invalid") {
          // A revoked QR must not keep showing the table's bill.
          billRef.current = undefined;
          setBill(undefined);
          setError(qrError(error));
        } else {
          setError(refreshError);
        }
      } finally {
        refreshing = false;
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    refreshRef.current = () => void refresh();
    void refresh();
    const onVisible = () => {
      if (document.visibilityState !== "hidden") void refresh();
    };
    const timer = window.setInterval(onVisible, 15000);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("online", onVisible);
    return () => {
      controller.abort();
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("online", onVisible);
    };
  }, [token, reload]);
  const time = (value: Date) =>
    new Intl.DateTimeFormat(locale, { hour: "2-digit", minute: "2-digit" }).format(value);
  const formatMoney = (amount: number, currency: string) =>
    new Intl.NumberFormat(locale, { style: "currency", currency }).format(amount / 100);
  // Calling the staff is not a payment: the bill stays open until a staff member confirms it.
  const callStaff = async () => {
    if (calling) return;
    setCalling(true);
    setCallError("");
    try {
      const result = await callTableStaff(token, tipToSend(tipDraft));
      billRef.current = result;
      setBill(result);
      setUpdatedAt(new Date());
    } catch (error) {
      // not_found: the visit was settled meanwhile; the refresh shows it.
      if (error instanceof APIError && error.code === "not_found") refreshRef.current();
      else if (error instanceof APIError && error.code === "qr_invalid")
        setCallError(qrError(error));
      else setCallError(callFailed);
    } finally {
      setCalling(false);
    }
  };
  const header = (
    <header className="dish-table-bill-header">
      <Link className="dish-table-bill-control" href={basePath} aria-label={t("Назад к столу")}>
        <ArrowLeft className="dish-table-bill-back" size={20} aria-hidden="true" />
        <X className="dish-table-bill-close" size={20} aria-hidden="true" />
      </Link>
      <div>
        <h1>{t("Общий счёт")}</h1>
        <p>
          {t("Стол {number}", { number: tableIdentifier })}
          {updatedAt && ` · ${t("обновлено в {time}", { time: time(updatedAt) })}`}
        </p>
      </div>
      <button
        type="button"
        className="dish-table-refresh dish-table-bill-control"
        aria-label={t("Обновить счёт")}
        aria-busy={loading}
        disabled={loading}
        onClick={() => refreshRef.current()}
      >
        <RefreshCw size={20} aria-hidden="true" className={loading ? "spinning" : ""} />
      </button>
    </header>
  );
  const retry = (
    <button
      className="button secondary"
      type="button"
      onClick={() => {
        setError("");
        setReload((value) => value + 1);
      }}
    >
      {t("Повторить")}
    </button>
  );
  if (bill === undefined)
    return (
      <>
        {header}
        <div className="dish-table-bill-card" role={error ? "alert" : "status"}>
          {error ? (
            <div className="dish-table-bill-problem">
              <p>
                {t(
                  error === refreshError ? "Не удалось загрузить счёт. Попробуйте ещё раз." : error,
                )}
              </p>
              {retry}
            </div>
          ) : (
            t("Загружаем счёт...")
          )}
        </div>
      </>
    );
  const offline = error && (
    <div className="dish-table-bill-offline" role="alert">
      <WifiOff size={18} aria-hidden="true" />
      <p>
        {t(error)} {updatedAt && t("Показан счёт на {time}.", { time: time(updatedAt) })}
      </p>
      {retry}
    </div>
  );
  if (!bill || !bill.items.length)
    return (
      <>
        {header}
        {offline}
        {closed ? (
          <BillPaid bill={closed} menuPath={`${basePath}/menu`} money={formatMoney} />
        ) : (
          <section className="dish-table-empty">
            <span className="dish-table-empty-icon">
              <ReceiptText size={28} aria-hidden="true" />
            </span>
            <h2>{t("Пока нет заказов")}</h2>
            <p>{t("Выберите блюда в меню — они появятся в общем счёте.")}</p>
            <Link className="dish-table-empty-action" href={`${basePath}/menu`}>
              {t("Открыть меню")}
              <ArrowRight size={18} aria-hidden="true" />
            </Link>
          </section>
        )}
      </>
    );
  const money = (amount: number) => formatMoney(amount, bill.currency);
  const pending = bill.status === "payment_pending";
  const calledAt = bill.payment_requested_at ? new Date(bill.payment_requested_at) : undefined;
  // Once the staff are called, the server's bill already carries the guest's tip.
  const billTip =
    pending || calledAt ? 0 : tipAmount(bill.subtotal_minor, tipToSend(tipDraft) ?? null);
  const tipTotal = bill.tip_minor + (billTip ?? 0);
  const payTotal = bill.total_minor + (billTip ?? 0);
  const currencySymbol =
    new Intl.NumberFormat(locale, { style: "currency", currency: bill.currency })
      .formatToParts(0)
      .find((part) => part.type === "currency")?.value ?? bill.currency;
  // Tip, tax and fees; with none of them the bill shows the total alone.
  const extras = (
    [
      ["Чаевые", tipTotal],
      ["Налог", bill.tax_minor],
      ["Сервисный сбор", bill.service_fee_minor],
    ] as const
  ).filter(([, amount]) => amount !== 0);
  return (
    <>
      {header}
      {offline}
      <section
        className="dish-table-bill-card dish-table-bill-grid"
        aria-label={t("Общий счёт")}
        aria-busy={loading}
      >
        <div className="dish-table-bill-orders">
          <div className="dish-table-bill-section-head">
            <h2>{t("Заказы стола")}</h2>
            <span>
              {dishCount(
                t,
                bill.items.reduce((sum, item) => sum + item.quantity, 0),
                locale,
              )}
            </span>
          </div>
          <ul className="dish-table-bill-items">
            {billLines(bill.items).map((item, index) => {
              const image = item.menu_item_id ? images.get(item.menu_item_id) : undefined;
              return (
                <li key={`${item.order_id}-${index}`}>
                  <span
                    className="dish-table-bill-thumb"
                    aria-hidden="true"
                    style={image ? { backgroundImage: `url(${JSON.stringify(image)})` } : undefined}
                  />
                  <div>
                    <strong>{item.name}</strong>
                    <small>
                      {item.quantity} × {money(item.unit_price_minor)}
                    </small>
                  </div>
                  <b>{money(item.total_minor)}</b>
                </li>
              );
            })}
          </ul>
          <dl className="dish-table-totals">
            {extras.length > 0 && (
              <div>
                <dt>{t("Блюда")}</dt>
                <dd>{money(bill.subtotal_minor)}</dd>
              </div>
            )}
            {extras.map(([label, amount]) => (
              <div key={label}>
                <dt>{t(label)}</dt>
                <dd>{money(amount)}</dd>
              </div>
            ))}
            <div className="dish-table-total">
              <dt>{t("Итого")}</dt>
              <dd>{money(payTotal)}</dd>
            </div>
          </dl>
        </div>
        <div className="dish-table-bill-pay">
          {/* Payment method: cash calls the staff; the online methods are a mock-up (V-TBL-06/08). */}
          {!pending && !calledAt && (
            <BillTip
              value={tipDraft}
              onChange={setTipDraft}
              amount={billTip}
              money={money}
              symbol={currencySymbol}
            />
          )}
          {!pending && !calledAt && (
            <TablePaymentMethods
              amount={billTip === null ? "—" : money(payTotal)}
              disabled={billTip === null}
              calling={calling}
              onPayCash={() => void callStaff()}
            />
          )}
          {pending || calledAt ? (
            <div className="dish-table-called" role="status">
              <span className="dish-table-called-icon" aria-hidden="true">
                {!pending && <span className="dish-table-called-ring" />}
                <span className="dish-table-called-disc">
                  {pending ? <Clock3 size={26} /> : <HandCoins size={26} />}
                </span>
              </span>
              <strong>{t(pending ? "Счёт передан на оплату" : "Сотрудник уже идёт")}</strong>
              <p>
                {t(
                  pending
                    ? "Новые заказы временно недоступны, пока сотрудник проводит расчёт."
                    : "Сотрудник подойдёт к вашему столу и примет оплату.",
                )}
              </p>
              <span className="dish-table-called-amount">
                {t("К оплате")} <b>{money(payTotal)}</b>
              </span>
            </div>
          ) : (
            callError && (
              <p className="dish-table-call-error" role="alert">
                {t(callError)}
              </p>
            )
          )}
        </div>
      </section>
    </>
  );
}
