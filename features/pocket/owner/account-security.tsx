"use client";

import { useEffect, useState } from "react";
import { ChevronRight, KeyRound, Lock, Mail, ShieldCheck } from "lucide-react";
import {
  disconnectGoogle,
  getOAuthProviders,
  googleConnectURL,
  requestPasswordReset,
  type AuthUser,
} from "../../../lib/auth-api";
import { useLocalizedError } from "../error-message";
import { GoogleLogo } from "../google-logo";
import { useI18n } from "../i18n";
import { Button } from "../ui";

// What the API puts in ?google= when the browser comes back from connecting Google.
const connectErrors: Record<string, string> = {
  failed: "Не удалось подключить Google. Попробуйте еще раз",
  cancelled: "Подключение Google отменено",
  email: "Выберите Google-аккаунт с тем же e-mail, что и в Pocket",
  linked: "Этот Google-аккаунт уже подключен к другому пользователю",
};

/** The ways into the account: e-mail, password and Google. */
export function AccountSecurityList({
  user,
  embedded,
  notify,
  onUpdate,
  onEdit,
  connectResult,
}: {
  user: AuthUser;
  // Dish has its own list: tone icons and chevrons instead of text buttons.
  embedded: boolean;
  notify: (message: string) => void;
  onUpdate: (user: AuthUser) => void;
  onEdit: (editor: "email" | "password") => void;
  connectResult?: string;
}) {
  const { locale, t } = useI18n();
  const errorMessage = useLocalizedError();
  const product = embedded ? "dish" : "vendor";
  const hasPassword = user.has_password !== false;
  const connected = Boolean(user.providers?.includes("google"));
  const onlyGoogle = connected && !hasPassword;
  const [available, setAvailable] = useState(false);
  const [busy, setBusy] = useState(false);
  const [linkSent, setLinkSent] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    getOAuthProviders()
      .then((providers) => active && setAvailable(providers.includes("google")))
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (caught) {
      setError(errorMessage(caught));
    } finally {
      setBusy(false);
    }
  };
  // By letter, not here: someone at an unattended screen must not be able to set their own password.
  const sendPasswordLink = () =>
    run(async () => {
      await requestPasswordReset(user.email, locale, product);
      setLinkSent(true);
    });
  const disconnect = () =>
    run(async () => {
      onUpdate(await disconnectGoogle());
      notify("Google отключен");
    });
  const connect = () => {
    const { pathname, search } = window.location;
    window.location.assign(googleConnectURL(product, locale, `${pathname}${search}`));
  };

  const editLabel = <ChevronRight size={18} aria-hidden="true" />;
  const problem = error || (connectResult && connectErrors[connectResult]) || "";

  const problemText = problem && (
    <p className="form-error" role="alert">
      {t(problem)}
    </p>
  );
  const linkSentText = linkSent && (
    <small role="status">
      {t("Отправили ссылку на ваш e-mail. После смены пароля войдите заново.")}
    </small>
  );

  if (!embedded)
    return (
      <>
        {!hasPassword && !linkSent && (
          <div className="account-security-tip">
            <span className="account-badge" data-tone="security">
              <ShieldCheck size={22} aria-hidden="true" />
            </span>
            <div>
              <strong>{t("Один способ входа")}</strong>
              <p>{t("Задайте пароль — войдете, даже если потеряете доступ к Google.")}</p>
            </div>
            <Button disabled={busy} onClick={sendPasswordLink}>
              {t("Задать пароль")}
            </Button>
          </div>
        )}
        {!hasPassword && linkSent && (
          <div className="account-security-tip account-security-sent" role="status">
            <span className="account-badge" data-tone="email">
              <Mail size={22} aria-hidden="true" />
            </span>
            <div>
              <strong>{t("Проверьте почту")}</strong>
              <p>
                {t("Письмо со ссылкой отправлено на")} <b>{user.email}</b>
              </p>
              <ol>
                <li>{t("Откройте письмо от Pocket и нажмите на ссылку")}</li>
                <li>{t("Придумайте пароль")}</li>
                <li>{t("Войдите заново — по e-mail и паролю или через Google")}</li>
              </ol>
              <small>
                {t("Нет письма? Проверьте папку «Спам».")}{" "}
                <button type="button" disabled={busy} onClick={sendPasswordLink}>
                  {t("Отправить еще раз")}
                </button>
              </small>
            </div>
          </div>
        )}
        {problemText}
        <div className="account-security-list">
          {(connected || available) && (
            <div>
              <span className="account-badge account-google-icon">
                <GoogleLogo />
              </span>
              <div>
                <strong>Google</strong>
                {/* The e-mail can only change after a password is set, so until then it is Google's too. */}
                {onlyGoogle ? (
                  <p className="account-google-email">{user.email}</p>
                ) : (
                  <p>{connected ? t("Подключен") : t("Не подключен")}</p>
                )}
              </div>
              {onlyGoogle && <span className="account-connected">{t("Подключен")}</span>}
              {connected && hasPassword && (
                <Button
                  kind="quiet"
                  ariaLabel={t("Отключить Google")}
                  disabled={busy}
                  onClick={disconnect}
                >
                  {t("Отключить")}
                </Button>
              )}
              {!connected && (
                <Button kind="quiet" ariaLabel={t("Подключить Google")} onClick={connect}>
                  {t("Подключить")}
                </Button>
              )}
            </div>
          )}
          <div>
            <span className="account-badge" data-tone="email">
              <Mail size={22} aria-hidden="true" />
            </span>
            <div>
              <strong>E-mail</strong>
              <p>{user.email}</p>
              {!hasPassword && (
                <small>
                  <Lock size={14} aria-hidden="true" />
                  {t("Изменить можно после того, как зададите пароль")}
                </small>
              )}
            </div>
            <Button
              kind="quiet"
              ariaLabel={t("Изменить e-mail")}
              disabled={!hasPassword}
              onClick={() => onEdit("email")}
            >
              {t("Изменить")}
            </Button>
          </div>
          <div>
            <span className="account-badge" data-tone="security">
              <Lock size={22} aria-hidden="true" />
            </span>
            <div>
              <strong>{t("Пароль")}</strong>
              <p className="account-security-note">
                {hasPassword
                  ? "••••••••••••"
                  : linkSent
                    ? t("Ждем, пока вы зададите его по ссылке из письма")
                    : t("Не задан — сейчас вы входите через Google")}
              </p>
            </div>
            {hasPassword ? (
              <Button
                kind="quiet"
                ariaLabel={t("Изменить пароль")}
                onClick={() => onEdit("password")}
              >
                {t("Изменить")}
              </Button>
            ) : (
              !linkSent && (
                <Button ariaLabel={t("Задать пароль")} disabled={busy} onClick={sendPasswordLink}>
                  {t("Задать")}
                </Button>
              )
            )}
          </div>
        </div>
      </>
    );

  return (
    <>
      <div className="account-security-list">
        <div>
          <span className="dish-account-icon tone-blue" aria-hidden="true">
            <Mail size={19} />
          </span>
          <div>
            <strong>E-mail</strong>
            <p>{user.email}</p>
            {!hasPassword && <small>{t("Чтобы сменить e-mail, сначала задайте пароль")}</small>}
          </div>
          {hasPassword && (
            <Button kind="quiet" ariaLabel={t("Изменить e-mail")} onClick={() => onEdit("email")}>
              {editLabel}
            </Button>
          )}
        </div>
        <div>
          <span className="dish-account-icon tone-violet" aria-hidden="true">
            <KeyRound size={19} />
          </span>
          <div>
            <strong>{t("Пароль")}</strong>
            <p className={hasPassword ? undefined : "account-security-note"}>
              {hasPassword ? "••••••••••••" : t("Не обязателен: вы входите через Google")}
            </p>
            {linkSentText}
          </div>
          {hasPassword ? (
            <Button
              kind="quiet"
              ariaLabel={t("Изменить пароль")}
              onClick={() => onEdit("password")}
            >
              {editLabel}
            </Button>
          ) : (
            !linkSent && (
              <Button
                className="account-security-action"
                kind="quiet"
                disabled={busy}
                onClick={sendPasswordLink}
              >
                {t("Задать пароль")}
              </Button>
            )
          )}
        </div>
        {(connected || available) && (
          <div>
            <span className="dish-account-icon account-google-icon" aria-hidden="true">
              <GoogleLogo />
            </span>
            <div>
              <strong>Google</strong>
              <p>{connected ? t("Подключен") : t("Не подключен")}</p>
            </div>
            {connected
              ? hasPassword && (
                  <Button
                    className="account-security-action"
                    kind="quiet"
                    ariaLabel={t("Отключить Google")}
                    disabled={busy}
                    onClick={disconnect}
                  >
                    {t("Отключить")}
                  </Button>
                )
              : available && (
                  <Button
                    className="account-security-action"
                    kind="quiet"
                    ariaLabel={t("Подключить Google")}
                    onClick={connect}
                  >
                    {t("Подключить")}
                  </Button>
                )}
          </div>
        )}
      </div>
      {problemText}
    </>
  );
}
