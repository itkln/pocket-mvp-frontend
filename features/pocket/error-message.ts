"use client";

import { useCallback } from "react";
import { APIError } from "../../lib/api-client";
import { translate, useI18n } from "./i18n";
import { type Locale } from "./locales";

const errorSourceByCode: Record<string, string> = {
  invalid_request: "Проверьте введенные данные",
  invalid_input: "Проверьте введенные данные",
  account_exists: "Аккаунт с таким e-mail уже существует",
  invalid_credentials: "Неверный e-mail или пароль",
  invalid_current_password: "Текущий пароль указан неверно",
  password_required: "Сначала задайте пароль: сейчас это единственный способ входа",
  invalid_avatar: "Используйте JPEG, PNG или WebP",
  avatar_too_large: "Фотография должна быть меньше 2 МБ",
  invalid_reset_token: "Ссылка недействительна или устарела",
  too_many_attempts: "Слишком много попыток. Попробуйте через 15 минут",
  unauthorized: "Требуется вход в аккаунт",
  not_found: "Объект не найден или недоступен",
  conflict: "Такой объект уже существует или используется",
  table_occupied: "За этим столом уже сидят гости",
  table_reserved: "Стол забронирован на это время",
  reservation_not_seatable: "Эту бронь уже нельзя посадить",
  reservation_closed: "Бронь уже закрыта: гости сели, ушли или бронь отменена",
  reservation_not_started: "Отметить, что гости не пришли, можно после времени брони",
  preorder_in_progress: "Предзаказ уже готовится. Сначала завершите или отмените его в заказах",
  preorder_paid: "Предзаказ оплачен. Сначала оформите возврат",
  order_status_conflict: "Заказ уже изменил другой сотрудник. Показан текущий статус",
  table_in_use:
    "Стол нельзя удалить: у него есть предстоящая бронь, гости или открытый счёт. Отмените удаление",
  shift_not_staff: "Смену начинают сотрудники заведения. Владелец назначает столы без смены",
  shift_closed: "Смена сотрудника уже завершена",
  table_assigned: "Этот стол уже обслуживает другой официант",
  forbidden: "Недостаточно прав для этого действия",
  internal_server_error: "Не удалось выполнить запрос",
  request_failed: "Сервер временно недоступен. Попробуйте еще раз",
};

export function localizedErrorMessage(
  error: unknown,
  locale: Locale,
  fallback = "Не удалось выполнить действие",
) {
  const source = error instanceof APIError ? (errorSourceByCode[error.code] ?? fallback) : fallback;
  return translate(source, locale);
}

export function useLocalizedError() {
  const { locale } = useI18n();
  return useCallback(
    (error: unknown, fallback?: string) => localizedErrorMessage(error, locale, fallback),
    [locale],
  );
}
