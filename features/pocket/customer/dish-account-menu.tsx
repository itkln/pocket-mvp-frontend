"use client";

import { useEffect, useState } from "react";
import {
  CalendarDays,
  ChevronRight,
  Globe,
  LogOut,
  ReceiptText,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import type { AuthUser } from "../../../lib/auth-api";
import { isUpcomingReservation, listCustomerReservations } from "../../../lib/reservations-api";
import { userInitials } from "../model";
import { localeOptions, useI18n } from "../i18n";

export function DishMenuRow({
  icon: Icon,
  label,
  description,
  value,
  onClick,
  className = "",
  tone,
}: {
  icon: LucideIcon;
  label: string;
  description?: string;
  // Shown on the right, before the chevron (a count or the current choice).
  value?: string;
  onClick: () => void;
  className?: string;
  tone?: "blue" | "orange" | "green" | "red" | "violet" | "purple" | "teal";
}) {
  return (
    <button
      type="button"
      className={`dish-account-row ${className}`.trim()}
      aria-label={description || value ? `${label}: ${description ?? value}` : label}
      onClick={onClick}
    >
      <span className={`dish-account-icon ${tone ? `tone-${tone}` : ""}`.trim()}>
        <Icon size={tone ? 19 : 23} strokeWidth={2} aria-hidden="true" />
      </span>
      <span className="dish-account-row-copy">
        <span>{label}</span>
        {description && <small>{description}</small>}
      </span>
      {value && (
        <span className="dish-account-row-value" aria-hidden="true">
          {value}
        </span>
      )}
      <ChevronRight className="dish-account-chevron" size={22} aria-hidden="true" />
    </button>
  );
}

export function DishAccountMenu({
  user,
  onNavigate,
  onLogin,
  onLogout,
  onOpenLanguage,
  onOpenHistory,
}: {
  user: AuthUser | null;
  onNavigate: (target: string) => void;
  onLogin: () => void;
  onLogout?: () => void;
  onOpenLanguage?: () => void;
  // Table order history for the current venue or QR table.
  onOpenHistory?: () => void;
}) {
  const { locale, t } = useI18n();
  const [upcoming, setUpcoming] = useState<number>();
  const userID = user?.id;
  useEffect(() => {
    if (!userID) return;
    const controller = new AbortController();
    listCustomerReservations(controller.signal)
      .then((items) =>
        setUpcoming(items.filter((item) => isUpcomingReservation(item, Date.now())).length),
      )
      .catch(() => {});
    return () => controller.abort();
  }, [userID]);
  const name =
    user && ([user.first_name, user.last_name].filter(Boolean).join(" ") || t("Профиль"));
  return (
    <div className="dish-account-menu">
      <section className="dish-account-card dish-account-intro">
        {user ? (
          <button
            type="button"
            className="dish-account-identity"
            aria-label={t("Редактировать профиль")}
            onClick={() => onNavigate("settings?section=profile")}
          >
            <span
              className="dish-account-avatar"
              style={
                user.avatar_url
                  ? { backgroundImage: `url(${JSON.stringify(user.avatar_url)})` }
                  : undefined
              }
            >
              {!user.avatar_url && userInitials(user)}
            </span>
            <span className="dish-account-identity-copy">
              <strong>{name}</strong>
              <small>{user.email}</small>
            </span>
            <ChevronRight size={20} aria-hidden="true" />
          </button>
        ) : (
          <div className="dish-account-login">
            <h3>{t("Войдите в аккаунт")}</h3>
            <p>{t("Управляйте профилем и бронированиями.")}</p>
            <button type="button" onClick={onLogin}>
              {t("Войти")}
            </button>
          </div>
        )}
      </section>
      {user && (
        <section className="dish-account-card" aria-label={t("Мои брони")}>
          <DishMenuRow
            icon={CalendarDays}
            label={t("Мои брони")}
            tone="orange"
            value={upcoming ? String(upcoming) : undefined}
            onClick={() => onNavigate("reservations")}
          />
          {onOpenHistory && (
            <DishMenuRow
              icon={ReceiptText}
              label={t("История заказов")}
              tone="green"
              onClick={onOpenHistory}
            />
          )}
        </section>
      )}
      {(user || onOpenLanguage) && (
        <section className="dish-account-card" aria-label={t("Настройки")}>
          {user && (
            <>
              <DishMenuRow
                icon={ShieldCheck}
                label={t("Безопасность")}
                tone="violet"
                onClick={() => onNavigate("settings?section=security")}
              />
            </>
          )}
          {onOpenLanguage && (
            <DishMenuRow
              icon={Globe}
              label={t("Язык")}
              tone="purple"
              value={localeOptions.find((option) => option.value === locale)?.label}
              onClick={onOpenLanguage}
            />
          )}
        </section>
      )}
      {user && onLogout && (
        <section className="dish-account-card">
          <DishMenuRow
            className="dish-account-logout"
            icon={LogOut}
            label={t("Выйти из аккаунта")}
            tone="red"
            onClick={onLogout}
          />
        </section>
      )}
    </div>
  );
}
