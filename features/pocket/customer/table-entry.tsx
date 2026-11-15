"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CircleCheck,
  Clock3,
  HandCoins,
  History,
  Menu,
  ReceiptText,
  RefreshCw,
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
import { BillTip } from "./table/bill-tip";
import { tipAmount, tipSelection, type TipDraft, type TipSelection } from "../../../lib/gratuity";

const qrError = (error: unknown) =>
  error instanceof APIError && error.code === "qr_invalid"
    ? "QR-код недействителен. Попросите сотрудника заведения показать новый код."
    : "Не удалось открыть стол. Попробуйте ещё раз.";

export function TableEntry({
  token,
  basePath,
  billPage = false,
  onSettings,
  onHistory,
}: {
  token: string;
  basePath: string;
  billPage?: boolean;
  onSettings: (page: "menu" | "language") => void;
  onHistory: () => void;
}) {
  const { locale, t } = useI18n();
  const [context, setContext] = useState<{ table: TableContext; venue: PublicVenue }>();
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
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
        </div>
      </div>
      <div className="dish-table-actions">
        <Link className="dish-table-action primary" href={`${basePath}/bill`}>
          <ReceiptText size={24} aria-hidden="true" />
          <strong>{t("Оплатить счёт")}</strong>
          <ArrowRight size={21} aria-hidden="true" />
        </Link>
        <Link className="dish-table-action secondary" href={`${basePath}/menu`}>
          <Utensils size={24} aria-hidden="true" />
          <strong>{t("Заказать за стол")}</strong>
          <ArrowRight size={21} aria-hidden="true" />
        </Link>
        <button
          className="dish-table-action secondary"
          type="button"
          aria-haspopup="dialog"
          onClick={onHistory}
        >
          <History size={24} aria-hidden="true" />
          <strong>{t("История заказов")}</strong>
          <ArrowRight size={21} aria-hidden="true" />
        </button>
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

// "3 блюда" with the plural form of the interface language.
const dishCount = (t: ReturnType<typeof useI18n>["t"], count: number, locale: Locale) => {
  const form = new Intl.PluralRules(locale === "ua" ? "uk" : locale).select(count);
  const key = form === "one" ? "{count} блюдо" : form === "few" ? "{count} блюда" : "{count} блюд";
  return t(key, { count });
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
  const [closed, setClosed] = useState<{ currency: string; called: boolean } | null>(null);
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
        <section className="dish-table-empty">
          <span className="dish-table-empty-icon">
            {closed ? (
              <CircleCheck size={28} aria-hidden="true" />
            ) : (
              <ReceiptText size={28} aria-hidden="true" />
            )}
          </span>
          <h2>
            {t(
              closed?.called ? "Оплата подтверждена" : closed ? "Счёт закрыт" : "Пока нет заказов",
            )}
          </h2>
          {closed && (
            <p className="dish-table-zero">
              {t("Текущий счёт: {amount}", { amount: formatMoney(0, closed.currency) })}
            </p>
          )}
          <p>
            {t(
              closed?.called
                ? "Спасибо! Сотрудник подтвердил оплату. Новый заказ откроет новый счёт."
                : closed
                  ? "Спасибо! Новый заказ откроет новый счёт."
                  : "Выберите блюда в меню — они появятся в общем счёте.",
            )}
          </p>
          <Link className="dish-table-empty-action" href={`${basePath}/menu`}>
            {t("Открыть меню")}
            <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </section>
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
            {bill.items.map((item, index) => {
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
