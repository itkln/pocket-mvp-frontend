"use client";

import { useEffect, useState } from "react";
import {
  CalendarClock,
  Download,
  Globe2,
  ReceiptText,
  ShoppingBag,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import {
  getOwnerAnalytics,
  type AnalyticsPeriod,
  type OwnerAnalytics,
} from "../../../lib/owner-api";
import { Button, CountUp, EmptyIllustration, PageHeader, PanelTitle, StatCard, money } from "../ui";
import { useOwnerWorkspace } from "./context";
import { localeTags, useI18n } from "../i18n";
import { useLocalizedError } from "../error-message";

const periods: Array<{ id: AnalyticsPeriod; label: string }> = [
  { id: "today", label: "Сегодня" },
  { id: "7d", label: "7 дней" },
  { id: "30d", label: "30 дней" },
];

const channels: Record<string, { label: string; icon: LucideIcon }> = {
  dine_in: { label: "В зале", icon: Utensils },
  online: { label: "Онлайн", icon: Globe2 },
  pickup: { label: "Самовывоз", icon: ShoppingBag },
  preorder: { label: "Предзаказ", icon: CalendarClock },
};

// The owner's report: money received (payments net of refunds), orders and what sells, over
// the venue's local days.
export function AnalyticsScreen() {
  const { t, locale } = useI18n();
  const localizedError = useLocalizedError();
  const { venueID, dashboard } = useOwnerWorkspace();
  const [period, setPeriod] = useState<AnalyticsPeriod>("7d");
  const [report, setReport] = useState<OwnerAnalytics | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!venueID) return;
    let active = true;
    getOwnerAnalytics(venueID, period)
      .then((next) => {
        if (!active) return;
        setReport(next);
        setError("");
      })
      .catch((reason) => {
        if (active) setError(localizedError(reason, "Не удалось загрузить аналитику"));
      });
    return () => {
      active = false;
    };
  }, [localizedError, period, venueID]);

  const shown = report?.period === period ? report : null;
  const currency = shown?.currency ?? "EUR";
  const amount = (minor: number) => money(minor / 100, currency);
  const dayLabel = (date: string, long = false) =>
    new Date(`${date}T12:00:00Z`).toLocaleDateString(localeTags[locale], {
      day: "numeric",
      month: long ? "long" : "short",
      timeZone: "UTC",
    });
  const bestDay = Math.max(1, ...(shown?.days.map((day) => day.revenue_minor) ?? [0]));
  const channelOrders = shown?.channels.reduce((sum, channel) => sum + channel.orders, 0) ?? 0;

  return (
    <>
      <PageHeader
        title={t("Аналитика")}
        subtitle={
          shown
            ? t("По времени заведения ({timezone})", { timezone: shown.timezone })
            : t("Загружаем")
        }
        actions={
          <>
            <div className="vendor-segmented" role="tablist" aria-label={t("Период")}>
              {periods.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={period === item.id}
                  className={period === item.id ? "active" : ""}
                  onClick={() => setPeriod(item.id)}
                >
                  {t(item.label)}
                </button>
              ))}
            </div>
            <Button kind="secondary" icon={Download} onClick={() => window.print()}>
              {t("Экспорт")}
            </Button>
          </>
        }
      />
      {error && (
        <p className="analytics-error" role="alert">
          {error}
        </p>
      )}
      <section className="vendor-stat-grid overview-stats">
        <StatCard
          title={t("Выручка")}
          value={
            <CountUp value={(shown?.revenue_minor ?? 0) / 100} format={(v) => money(v, currency)} />
          }
          caption={
            shown?.refunded_minor
              ? t("Оплачено {paid}, возвраты {refunded}", {
                  paid: amount(shown.paid_minor),
                  refunded: amount(shown.refunded_minor),
                })
              : t("Оплаты за вычетом возвратов")
          }
        />
        <StatCard
          title={t("Заказы")}
          value={<CountUp value={shown?.orders ?? 0} />}
          caption={t("Отменено: {count}", { count: shown?.cancelled_orders ?? 0 })}
        />
        <StatCard
          title={t("Средний чек")}
          value={
            <CountUp
              value={(shown?.average_check_minor ?? 0) / 100}
              format={(v) => money(v, currency)}
            />
          }
          caption={t("Оплат: {count}", { count: shown?.payments ?? 0 })}
        />
        <StatCard
          title={t("Средняя оценка")}
          value={
            dashboard?.average_rating ? (
              <CountUp value={dashboard.average_rating} format={(value) => value.toFixed(1)} />
            ) : (
              "—"
            )
          }
          caption={t("Опубликованные отзывы")}
        />
      </section>

      {shown && shown.days.length > 1 && (
        <section className="vendor-block analytics-days">
          <PanelTitle title={t("Выручка по дням")} subtitle={t("Оплаты за вычетом возвратов")} />
          <ol className={`analytics-bars ${shown.days.length > 14 ? "dense" : ""}`}>
            {shown.days.map((day) => (
              <li
                key={day.date}
                title={`${dayLabel(day.date, true)}: ${amount(day.revenue_minor)} · ${t("Заказов: {count}", { count: day.orders })}`}
              >
                <span className="analytics-bar">
                  <i style={{ height: `${(day.revenue_minor / bestDay) * 100}%` }} />
                </span>
                <small>{dayLabel(day.date)}</small>
                <span className="visually-hidden">
                  {amount(day.revenue_minor)}, {t("Заказов: {count}", { count: day.orders })}
                </span>
              </li>
            ))}
          </ol>
        </section>
      )}

      <section className="analytics-grid">
        <div className="vendor-block popular-list">
          <PanelTitle title={t("Популярные блюда")} subtitle={t("По проданному количеству")} />
          {shown?.popular.length ? (
            shown.popular.map((dish, index) => (
              <div className="popular-row" key={dish.menu_item_id || dish.name}>
                <span>{index + 1}</span>
                <p>
                  <strong>{dish.name}</strong>
                  <small>{t("Продано: {count}", { count: dish.quantity })}</small>
                </p>
                <b>{amount(dish.total_minor)}</b>
              </div>
            ))
          ) : (
            <EmptyIllustration
              icon={ReceiptText}
              title={t("Недостаточно данных")}
              text={t("Популярные блюда появятся после первых заказов за период.")}
            />
          )}
        </div>
        <div className="vendor-block channel-summary">
          <PanelTitle title={t("Заказы по каналам")} />
          {channelOrders ? (
            <div className="channel-summary-list">
              {shown!.channels.map((channel) => {
                const { label, icon: Icon } = channels[channel.channel] ?? {
                  label: channel.channel,
                  icon: ReceiptText,
                };
                const percentage = Math.round((channel.orders / channelOrders) * 100);
                return (
                  <div className="channel-summary-row" key={channel.channel}>
                    <span className={`channel-summary-icon channel-${channel.channel}`}>
                      <Icon size={21} />
                    </span>
                    <strong>{t(label)}</strong>
                    <span
                      className="channel-summary-progress"
                      role="progressbar"
                      aria-label={t(label)}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={percentage}
                    >
                      <i style={{ width: `${percentage}%` }} />
                    </span>
                    <b>{channel.orders}</b>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyIllustration
              icon={ReceiptText}
              title={t("Заказов пока нет")}
              text={t("Статистика появится после первого заказа.")}
            />
          )}
        </div>
      </section>
    </>
  );
}
