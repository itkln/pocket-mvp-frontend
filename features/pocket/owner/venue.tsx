"use client";

import { useRef, useState, type ChangeEvent } from "react";
import {
  Bell,
  Check,
  ChevronDown,
  Clock3,
  FileText,
  ImagePlus,
  ShoppingBag,
  Store,
  Trash2,
} from "lucide-react";
import { updateOwnerVenue, type OwnerVenue, type VenueInput } from "../../../lib/owner-api";
import {
  closeFromInput,
  defaultDayHours,
  normalizeOpeningHours,
  openingDayNames,
  openingDays,
  timeInputValue,
  validDayHours,
  validOpeningHours,
  type OpeningDay,
  type OpeningHours,
} from "../../../lib/opening-hours";
import { invalidLegalFields, readLegalDetails } from "../../../lib/legal-details";
import { useConfirm } from "../confirm-dialog";
import { useI18n } from "../i18n";
import { useLocalizedError } from "../error-message";
import { Button, Field, PageHeader, PanelTitle } from "../ui";
import { LegalSettings } from "./legal-settings";
import { PublicPageSettings } from "./public-page";
import { VenueLogo } from "../venue-logo";

const venueTabs = [
  { id: "Основное", icon: Store },
  { id: "Реквизиты", icon: FileText },
  { id: "Расписание", icon: Clock3 },
  { id: "Страница и QR", icon: Store },
  { id: "Заказы", icon: ShoppingBag },
  { id: "Уведомления", icon: Bell },
] as const;

type VenueScreenProps = {
  venue: OwnerVenue;
  notify: (message: string) => void;
  notifyError?: (message: string) => void;
  // Only the owner sees and changes the company details.
  owner?: boolean;
  onUpdate?: (venue: OwnerVenue) => void;
  onDelete?: () => Promise<void> | void;
};

export function VenueScreen({
  venue,
  notify,
  notifyError = notify,
  owner = false,
  onUpdate,
  onDelete,
}: VenueScreenProps) {
  const { t } = useI18n();
  const { confirm } = useConfirm();
  const errorMessage = useLocalizedError();
  const [tab, setTab] = useState("Основное");
  const [legalChecked, setLegalChecked] = useState(false);
  const tabs = venueTabs.filter((item) => owner || item.id !== "Реквизиты");
  const [draft, setDraft] = useState<VenueInput>({
    name: venue.name,
    description: venue.description,
    cuisine_type: venue.cuisine_type,
    phone: venue.phone,
    email: venue.email,
    address: venue.address,
    city: venue.city,
    postal_code: venue.postal_code,
    country_code: venue.country_code,
    timezone: venue.timezone,
    currency: venue.currency,
    status: venue.status,
    settings: editableVenueSettings(venue.settings),
  });
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [processingCover, setProcessingCover] = useState(false);
  const coverInput = useRef<HTMLInputElement>(null);
  const logoInput = useRef<HTMLInputElement>(null);
  const [processingLogo, setProcessingLogo] = useState(false);
  const logoImage = settingText(draft, "logo_image_url");
  const set = (field: keyof VenueInput, value: string | Record<string, unknown>) =>
    setDraft((current) => ({ ...current, [field]: value }));
  const coverImage = settingText(draft, "cover_image_url");
  const updateSettingValue = (key: string, value: unknown) =>
    setDraft((current) => ({ ...current, settings: { ...current.settings, [key]: value } }));
  const selectCover = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      notify("Выберите изображение в формате JPG, PNG или WebP");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      notify("Изображение должно быть меньше 10 МБ");
      return;
    }
    setProcessingCover(true);
    try {
      updateSettingValue("cover_image_url", await prepareCoverImage(file));
      notify("Обложка готова. Нажмите «Сохранить»");
    } catch {
      notify("Не удалось обработать изображение");
    } finally {
      setProcessingCover(false);
    }
  };
  const removeCover = async () => {
    if (
      !(await confirm({ description: t("Удалить обложку заведения?"), confirmLabel: t("Удалить") }))
    )
      return;
    updateSettingValue("cover_image_url", "");
  };
  const selectLogo = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      notify("Выберите изображение в формате JPG, PNG или WebP");
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      notify("Изображение должно быть меньше 10 МБ");
      return;
    }
    setProcessingLogo(true);
    try {
      updateSettingValue("logo_image_url", await prepareLogoImage(file));
      notify("Иконка готова. Нажмите «Сохранить»");
    } catch {
      notify("Не удалось обработать изображение");
    } finally {
      setProcessingLogo(false);
    }
  };
  const removeLogo = async () => {
    if (await confirm({ description: t("Удалить иконку заведения?"), confirmLabel: t("Удалить") }))
      updateSettingValue("logo_image_url", "");
  };
  const save = async () => {
    if (
      draft.settings?.opening_hours !== undefined &&
      !validOpeningHours(normalizeOpeningHours(draft.settings.opening_hours))
    ) {
      notify("Проверьте часы работы: закрытие должно быть позже открытия");
      setTab("Расписание");
      return;
    }
    if (
      owner &&
      invalidLegalFields(readLegalDetails(draft.settings?.legal), draft.country_code).length
    ) {
      notifyError("Проверьте реквизиты");
      setLegalChecked(true);
      setTab("Реквизиты");
      return;
    }
    setSaving(true);
    try {
      const updated = await updateOwnerVenue(venue.id, draft);
      onUpdate?.(updated);
      notify("Изменения сохранены");
    } catch (error) {
      notify(errorMessage(error, "Не удалось сохранить изменения"));
    } finally {
      setSaving(false);
    }
  };
  const removeVenue = async () => {
    if (
      !onDelete ||
      !(await confirm({
        title: t("Удалить заведение"),
        description: t("Удалить заведение «{name}» и связанные с ним данные?", {
          name: venue.name,
        }),
        confirmLabel: t("Удалить"),
      }))
    )
      return;
    setDeleting(true);
    try {
      await onDelete();
    } catch (error) {
      notify(errorMessage(error, "Не удалось удалить заведение"));
    } finally {
      setDeleting(false);
    }
  };

  const saveButton = (
    <Button
      icon={Check}
      disabled={saving || processingCover || processingLogo}
      onClick={() => void save()}
    >
      {saving ? t("Сохраняем...") : t("Сохранить")}
    </Button>
  );

  return (
    <div className="venue-settings-page">
      <PageHeader
        title={t("Заведение")}
        subtitle={venue.name}
        actions={
          tab !== "Страница и QR" ? (
            <div className="venue-desktop-save">{saveButton}</div>
          ) : undefined
        }
      />
      <label className="venue-section-select">
        <span>{t("Раздел")}</span>
        <select value={tab} onChange={(event) => setTab(event.target.value)}>
          {tabs.map((item) => (
            <option value={item.id} key={item.id}>
              {t(item.id)}
            </option>
          ))}
        </select>
        <ChevronDown size={17} />
      </label>
      <div className="settings-layout">
        <aside className="settings-nav">
          {tabs.map(({ id, icon: Icon }) => (
            <button className={tab === id ? "active" : ""} key={id} onClick={() => setTab(id)}>
              <Icon size={18} strokeWidth={1.8} />
              <span>{t(id)}</span>
            </button>
          ))}
        </aside>
        <section className="panel settings-form">
          {tab === "Страница и QR" ? (
            <PublicPageSettings venue={venue} notify={notify} />
          ) : tab === "Основное" ? (
            <>
              <PanelTitle title={t("Профиль заведения")} subtitle={t("Эти данные видят гости.")} />
              <div className="cover-upload">
                <div
                  className={`cover-photo ${coverImage ? "custom" : ""}`}
                  style={coverImage ? { backgroundImage: `url("${coverImage}")` } : undefined}
                  role="img"
                  aria-label={t("Обложка заведения")}
                />
                <input
                  ref={coverInput}
                  className="cover-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(event) => void selectCover(event)}
                />
                <div className="cover-actions">
                  {coverImage && (
                    <Button kind="secondary" icon={Trash2} onClick={() => void removeCover()}>
                      {t("Удалить")}
                    </Button>
                  )}
                  <Button
                    kind="secondary"
                    icon={ImagePlus}
                    disabled={processingCover}
                    onClick={() => coverInput.current?.click()}
                  >
                    {processingCover ? t("Обрабатываем...") : t("Изменить обложку")}
                  </Button>
                </div>
              </div>
              <div className="venue-logo-upload">
                <VenueLogo venueID={venue.id} name={draft.name} imageURL={logoImage} />
                <div className="venue-logo-upload-content">
                  <strong>{t("Иконка заведения")}</strong>
                  <p>{t("Показывается в подтверждении бронирования.")}</p>
                  <input
                    ref={logoInput}
                    className="cover-input"
                    type="file"
                    aria-label={t("Загрузить иконку заведения")}
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(event) => void selectLogo(event)}
                  />
                  <div className="venue-logo-upload-actions">
                    <Button
                      kind="secondary"
                      icon={ImagePlus}
                      disabled={processingLogo}
                      onClick={() => logoInput.current?.click()}
                    >
                      {processingLogo
                        ? t("Обрабатываем...")
                        : logoImage
                          ? t("Изменить иконку")
                          : t("Загрузить иконку")}
                    </Button>
                    {logoImage && (
                      <Button
                        kind="quiet"
                        icon={Trash2}
                        ariaLabel={t("Удалить иконку")}
                        onClick={() => void removeLogo()}
                      >
                        {t("Удалить")}
                      </Button>
                    )}
                  </div>
                </div>
              </div>
              <div className="form-grid">
                <Field label={t("Название")}>
                  <input value={draft.name} onChange={(event) => set("name", event.target.value)} />
                </Field>
                <Field label={t("Тип кухни")}>
                  <input
                    value={draft.cuisine_type ?? ""}
                    onChange={(event) => set("cuisine_type", event.target.value)}
                    placeholder={t("Современная европейская")}
                  />
                </Field>
                <Field label={t("Телефон")}>
                  <input
                    value={draft.phone ?? ""}
                    onChange={(event) => set("phone", event.target.value)}
                  />
                </Field>
                <Field label="E-mail">
                  <input
                    type="email"
                    value={draft.email ?? ""}
                    onChange={(event) => set("email", event.target.value)}
                  />
                </Field>
                <Field label={t("Город")}>
                  <input value={draft.city} onChange={(event) => set("city", event.target.value)} />
                </Field>
                <Field label={t("Адрес")}>
                  <input
                    value={draft.address}
                    onChange={(event) => set("address", event.target.value)}
                  />
                </Field>
                <Field label={t("Описание")} wide>
                  <textarea
                    value={draft.description ?? ""}
                    onChange={(event) => set("description", event.target.value)}
                  />
                </Field>
                <Field label={t("Статус")}>
                  <select
                    value={draft.status}
                    onChange={(event) => set("status", event.target.value)}
                  >
                    <option value="draft">{t("Черновик")}</option>
                    <option value="active">{t("Открыто")}</option>
                    <option value="paused">{t("Приостановлено")}</option>
                    <option value="closed">{t("Закрыто")}</option>
                  </select>
                </Field>
              </div>
              <PanelTitle
                title={t("Валюта")}
                subtitle={t("Используется в меню, заказах и отчетах.")}
              />
              <div className="form-grid localization-grid">
                <Field label={t("Валюта меню и заказов")}>
                  <select
                    value={draft.currency ?? "EUR"}
                    onChange={(event) => set("currency", event.target.value)}
                  >
                    {currencyOptions.map((option) => (
                      <option value={option.value} key={option.value}>
                        {t(option.label)}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
              {onDelete && (
                <section className="venue-delete-section">
                  <div>
                    <strong>{t("Удалить заведение")}</strong>
                    <p>{t("Меню, план зала и история заведения станут недоступны.")}</p>
                  </div>
                  <Button
                    kind="danger"
                    icon={Trash2}
                    disabled={deleting}
                    onClick={() => void removeVenue()}
                  >
                    {deleting ? t("Удаление...") : t("Удалить заведение")}
                  </Button>
                </section>
              )}
            </>
          ) : tab === "Реквизиты" ? (
            <LegalSettings draft={draft} setDraft={setDraft} checked={legalChecked} />
          ) : tab === "Расписание" ? (
            <ScheduleSettings draft={draft} setDraft={setDraft} />
          ) : tab === "Заказы" ? (
            <OrderSettings draft={draft} setDraft={setDraft} />
          ) : (
            <NotificationSettings draft={draft} setDraft={setDraft} />
          )}
          {tab !== "Страница и QR" && <footer className="venue-mobile-save">{saveButton}</footer>}
        </section>
      </div>
    </div>
  );
}

const currencyOptions = [
  { value: "EUR", label: "EUR · Евро (€)" },
  { value: "USD", label: "USD · Доллар США ($)" },
  { value: "GBP", label: "GBP · Фунт стерлингов (£)" },
  { value: "UAH", label: "UAH · Украинская гривна (₴)" },
  { value: "RUB", label: "RUB · Российский рубль (₽)" },
  { value: "CZK", label: "CZK · Чешская крона (Kč)" },
];

const editableVenueSettings = (settings: Record<string, unknown>) =>
  Object.fromEntries(
    Object.entries(settings).filter(
      ([key]) => key !== "floor_plan" && key !== "interface_language",
    ),
  );
const settingText = (draft: VenueInput, key: string, fallback = "") =>
  typeof draft.settings?.[key] === "string" ? String(draft.settings[key]) : fallback;

export const prepareCoverImage = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const objectURL = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      const targetRatio = 2;
      let sourceWidth = image.naturalWidth;
      let sourceHeight = image.naturalHeight;
      let sourceX = 0;
      let sourceY = 0;
      if (sourceWidth / sourceHeight > targetRatio) {
        sourceWidth = sourceHeight * targetRatio;
        sourceX = (image.naturalWidth - sourceWidth) / 2;
      } else {
        sourceHeight = sourceWidth / targetRatio;
        sourceY = (image.naturalHeight - sourceHeight) / 2;
      }
      const width = Math.min(1200, Math.round(sourceWidth));
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = Math.max(1, Math.round(width / targetRatio));
      const context = canvas.getContext("2d");
      if (!context) {
        URL.revokeObjectURL(objectURL);
        reject(new Error("Canvas is unavailable"));
        return;
      }
      context.fillStyle = "#ffffff";
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(
        image,
        sourceX,
        sourceY,
        sourceWidth,
        sourceHeight,
        0,
        0,
        canvas.width,
        canvas.height,
      );
      const firstPass = canvas.toDataURL("image/jpeg", 0.8);
      resolve(firstPass.length <= 800_000 ? firstPass : canvas.toDataURL("image/jpeg", 0.62));
      URL.revokeObjectURL(objectURL);
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectURL);
      reject(new Error("Invalid image"));
    };
    image.src = objectURL;
  });

export const prepareLogoImage = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const objectURL = URL.createObjectURL(file);
    const image = new Image();
    image.onload = () => {
      try {
        if (!image.naturalWidth || !image.naturalHeight)
          throw new Error("Invalid image dimensions");
        const canvas = document.createElement("canvas");
        const render = (size: number, quality: number) => {
          canvas.width = canvas.height = size;
          const context = canvas.getContext("2d");
          if (!context) throw new Error("Canvas is unavailable");
          const scale = Math.min(size / image.naturalWidth, size / image.naturalHeight);
          const width = image.naturalWidth * scale;
          const height = image.naturalHeight * scale;
          context.drawImage(image, (size - width) / 2, (size - height) / 2, width, height);
          return canvas.toDataURL("image/webp", quality);
        };
        let result = render(512, 0.85);
        if (result.length > 180_000) result = render(256, 0.7);
        if (result.length > 200_000) throw new Error("Image is too large");
        resolve(result);
      } catch (error) {
        reject(error);
      } finally {
        URL.revokeObjectURL(objectURL);
      }
    };
    image.onerror = () => {
      URL.revokeObjectURL(objectURL);
      reject(new Error("Invalid image"));
    };
    image.src = objectURL;
  });

type SettingsProps = {
  draft: VenueInput;
  setDraft: React.Dispatch<React.SetStateAction<VenueInput>>;
};
const settingsValue = (draft: VenueInput, key: string, fallback = false) =>
  typeof draft.settings?.[key] === "boolean" ? Boolean(draft.settings[key]) : fallback;
const updateSetting = (setDraft: SettingsProps["setDraft"], key: string, value: boolean) =>
  setDraft((current) => ({ ...current, settings: { ...current.settings, [key]: value } }));

function ScheduleSettings({ draft, setDraft }: SettingsProps) {
  const { t } = useI18n();
  return (
    <>
      <PanelTitle title={t("Часы работы")} subtitle={t("Доступность бронирований и заказов.")} />
      <div className="setting-toggles">
        <SettingToggle
          title={t("Онлайн-бронирование")}
          text={t(
            "Гости бронируют стол в Dish в рабочие часы. Выключите, чтобы закрыть онлайн-брони.",
          )}
          checked={settingsValue(draft, "schedule_enabled", true)}
          onChange={(value) => updateSetting(setDraft, "schedule_enabled", value)}
        />
        <SettingToggle
          title={t("Разрешить бронирование сегодня")}
          text={t("Гости могут выбрать свободное время на текущий день.")}
          checked={settingsValue(draft, "same_day_booking", true)}
          onChange={(value) => updateSetting(setDraft, "same_day_booking", value)}
        />
      </div>
      <OpeningHoursEditor draft={draft} setDraft={setDraft} />
    </>
  );
}

// The weekly hours guests see in Dish; bookings are offered only inside them.
function OpeningHoursEditor({ draft, setDraft }: SettingsProps) {
  const { t } = useI18n();
  const hours = normalizeOpeningHours(draft.settings?.opening_hours);
  const change = (day: OpeningDay, value: OpeningHours[OpeningDay]) =>
    setDraft((current) => ({
      ...current,
      settings: {
        ...current.settings,
        opening_hours: { ...normalizeOpeningHours(current.settings?.opening_hours), [day]: value },
      },
    }));
  return (
    <div className="opening-hours">
      <div className="opening-hours-heading">
        <strong>{t("Расписание по дням")}</strong>
        <p>{t("Гости видят его на странице заведения, брони принимаются только в эти часы.")}</p>
      </div>
      {openingDays.map((day) => {
        const value = hours[day];
        const invalid = value !== null && !validDayHours(value);
        const dayName = t(openingDayNames[day]);
        return (
          <div key={day} className={`opening-hours-row ${invalid ? "invalid" : ""}`}>
            <span className="opening-hours-day">{dayName}</span>
            <label className="switch" title={t(value ? "Открыто" : "Выходной")}>
              <input
                type="checkbox"
                aria-label={t("{day}: открыто", { day: dayName })}
                checked={value !== null}
                onChange={(event) =>
                  change(day, event.target.checked ? { ...defaultDayHours } : null)
                }
              />
              <span />
            </label>
            {value ? (
              <span className="opening-hours-times">
                <input
                  type="time"
                  aria-label={t("{day}: открытие", { day: dayName })}
                  value={timeInputValue(value.open)}
                  onChange={(event) => change(day, { ...value, open: event.target.value })}
                />
                <span aria-hidden="true">–</span>
                <input
                  type="time"
                  aria-label={t("{day}: закрытие", { day: dayName })}
                  value={timeInputValue(value.close)}
                  onChange={(event) =>
                    change(day, { ...value, close: closeFromInput(event.target.value) })
                  }
                />
              </span>
            ) : (
              <span className="opening-hours-closed">{t("Выходной")}</span>
            )}
            {invalid && <small role="alert">{t("Закрытие должно быть позже открытия")}</small>}
          </div>
        );
      })}
    </div>
  );
}
function OrderSettings({ draft, setDraft }: SettingsProps) {
  const { t } = useI18n();
  return (
    <>
      <PanelTitle title={t("Прием заказов")} subtitle={t("Доступные каналы для гостей.")} />
      <div className="setting-toggles">
        <SettingToggle
          title={t("Заказы в зале")}
          text={t("Заказ после сканирования QR-кода.")}
          checked={settingsValue(draft, "dine_in", true)}
          onChange={(value) => updateSetting(setDraft, "dine_in", value)}
        />
        <SettingToggle
          title={t("Предзаказ при бронировании")}
          text={t("Выбор блюд до визита.")}
          checked={settingsValue(draft, "preorder_enabled", settingsValue(draft, "preorder", true))}
          onChange={(value) => updateSetting(setDraft, "preorder_enabled", value)}
        />
      </div>
    </>
  );
}
function NotificationSettings({ draft, setDraft }: SettingsProps) {
  const { t } = useI18n();
  return (
    <>
      <PanelTitle title={t("Уведомления")} subtitle={t("События для владельца и команды.")} />
      <div className="setting-toggles">
        <SettingToggle
          title={t("Новый онлайн-заказ")}
          text={t("Уведомлять рабочие устройства.")}
          checked={settingsValue(draft, "notify_order", true)}
          onChange={(value) => updateSetting(setDraft, "notify_order", value)}
        />
        <SettingToggle
          title={t("Новый отзыв")}
          text={t("Уведомлять владельца о новой оценке.")}
          checked={settingsValue(draft, "notify_review", true)}
          onChange={(value) => updateSetting(setDraft, "notify_review", value)}
        />
      </div>
    </>
  );
}
function SettingToggle({
  title,
  text,
  checked,
  onChange,
}: {
  title: string;
  text: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div>
      <div>
        <strong>{title}</strong>
        <p>{text}</p>
      </div>
      <label className="switch">
        <input
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span />
      </label>
    </div>
  );
}
