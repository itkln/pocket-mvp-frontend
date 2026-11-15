"use client";

import Image from "next/image";
import Link from "next/link";
import { Eye, EyeOff, MailCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { useLocalizedError } from "../features/pocket/error-message";
import { useI18n } from "../features/pocket/i18n";
import { requestPasswordReset, resetPassword } from "../lib/auth-api";
import { dishAuthPath, dishReturnTo } from "../lib/dish-auth-navigation";

type RecoveryMode = "request" | "reset";

export default function PasswordRecoveryPage({
  mode,
  token = "",
  product = "vendor",
  returnTo,
}: {
  mode: RecoveryMode;
  token?: string;
  product?: "vendor" | "dish";
  returnTo?: string;
}) {
  const { locale, t } = useI18n();
  const authPath = (screen: "login" | "forgot-password") =>
    product !== "vendor" ? dishAuthPath(locale, screen, returnTo) : `/${locale}/${screen}`;
  const errorMessage = useLocalizedError();
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [ready, setReady] = useState(false);
  const [complete, setComplete] = useState(false);
  const [error, setError] = useState(
    mode === "reset" && !token ? "Ссылка недействительна или устарела" : "",
  );

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    if (mode === "reset" && data.get("password") !== data.get("confirmPassword")) {
      setError("Пароли не совпадают");
      return;
    }
    if (mode === "reset" && !token) {
      setError("Ссылка недействительна или устарела");
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      if (mode === "request")
        await requestPasswordReset(String(data.get("email")), locale, product);
      else await resetPassword(token, String(data.get("password")));
      setComplete(true);
    } catch (caught) {
      setError(errorMessage(caught, "Сервер временно недоступен. Попробуйте еще раз"));
    } finally {
      setSubmitting(false);
    }
  };

  const requestMode = mode === "request";
  const title = complete
    ? requestMode
      ? "Проверьте почту"
      : "Пароль изменен"
    : requestMode
      ? "Восстановление пароля"
      : "Новый пароль";
  const description = complete
    ? requestMode
      ? "Если аккаунт с таким e-mail существует, мы отправили ссылку для смены пароля."
      : "Теперь вы можете войти в Pocket с новым паролем."
    : requestMode
      ? "Укажите e-mail аккаунта. Мы отправим безопасную ссылку для смены пароля."
      : "Придумайте новый пароль длиной от 12 до 128 символов.";

  return (
    <main
      className={`auth-screen ${product === "vendor" ? "vendor-auth" : ""} ${product === "dish" ? "dish-auth" : ""}`}
    >
      <section className="auth-screen-content">
        <Link
          className="auth-brand"
          href={product === "dish" ? dishReturnTo(returnTo, locale) : `/${locale}`}
          aria-label={t("Pocket, на главную")}
        >
          <span className="auth-brand-mark">
            <Image src="/logo.svg" alt="" width={30} height={30} priority />
          </span>
          <strong>Pocket</strong>
        </Link>
        <header className="auth-heading">
          {complete && (
            <span className="auth-success-icon" aria-hidden="true">
              <MailCheck size={24} />
            </span>
          )}
          <h1>{t(title)}</h1>
          <p>{t(description)}</p>
        </header>

        {!complete && (
          <form
            className="auth-form"
            onSubmit={submit}
            onInput={(event) => setReady(event.currentTarget.checkValidity())}
            onChange={(event) => setReady(event.currentTarget.checkValidity())}
          >
            {requestMode ? (
              <label className="auth-field">
                <span>E-mail</span>
                <input
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="name@example.com"
                  required
                  autoFocus
                />
              </label>
            ) : (
              <>
                <label className="auth-field">
                  <span>{t("Новый пароль")}</span>
                  <span className="auth-password">
                    <input
                      name="password"
                      type={passwordVisible ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder={t("От 12 до 128 символов")}
                      minLength={12}
                      maxLength={128}
                      required
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => setPasswordVisible((current) => !current)}
                      aria-label={passwordVisible ? t("Скрыть пароль") : t("Показать пароль")}
                    >
                      {passwordVisible ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </span>
                </label>
                <label className="auth-field">
                  <span>{t("Повторите новый пароль")}</span>
                  <span className="auth-password">
                    <input
                      name="confirmPassword"
                      type={confirmPasswordVisible ? "text" : "password"}
                      autoComplete="new-password"
                      placeholder={t("Повторите новый пароль")}
                      minLength={12}
                      maxLength={128}
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setConfirmPasswordVisible((current) => !current)}
                      aria-label={
                        confirmPasswordVisible ? t("Скрыть пароль") : t("Показать пароль")
                      }
                    >
                      {confirmPasswordVisible ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </span>
                </label>
              </>
            )}
            {error && (
              <p className="auth-error" role="alert">
                {t(error)}
              </p>
            )}
            {!requestMode && error && (
              <Link className="auth-recovery-link" href={authPath("forgot-password")}>
                {t("Запросить новую ссылку")}
              </Link>
            )}
            <button
              className={`auth-submit ${product === "dish" && !ready ? "not-ready" : ""}`}
              type="submit"
              disabled={submitting || (!requestMode && !token)}
            >
              {submitting
                ? requestMode
                  ? t("Отправляем...")
                  : t("Сохраняем...")
                : requestMode
                  ? t("Отправить ссылку")
                  : t("Сохранить пароль")}
            </button>
          </form>
        )}

        <p className="auth-switch">
          <span className="auth-switch-text">
            {complete && requestMode ? t("Не получили письмо?") : t("Вспомнили пароль?")}
          </span>{" "}
          {complete && requestMode ? (
            <button type="button" className="auth-link-button" onClick={() => setComplete(false)}>
              {t("Отправить еще раз")}
            </button>
          ) : (
            <Link href={authPath("login")}>{t("Вернуться ко входу")}</Link>
          )}
        </p>
      </section>
    </main>
  );
}
