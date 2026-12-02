"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Download,
  ExternalLink,
  Printer,
  QrCode,
  X,
} from "lucide-react";
import { issueTableQR, type TableQRCode } from "../../../lib/table-orders-api";
import { useConfirm } from "../confirm-dialog";
import { useI18n } from "../i18n";
import { plural } from "../plural";
import type { FloorTable } from "./floor-model";
import {
  defaultQRStyle,
  loadQRStyle,
  qrArtworkSVG,
  qrCardInk,
  qrContrastIssue,
  qrSymbolSVG,
  saveQRStyle,
  svgDataURL,
  type QRStyle,
} from "./qr-style";
import { downloadTableQr, localQRCode, qrCardText } from "./table-qr";

type Translate = ReturnType<typeof useI18n>["t"];
type Hall = { name: string; tables: FloorTable[] };

const inks = [
  ["Чёрный", "#17212b"],
  ["Синий", "#2f74b5"],
  ["Зелёный", "#2f7d55"],
  ["Охра", "#8a5a12"],
  ["Красный", "#a8322a"],
  ["Фиолетовый", "#6a3f9b"],
] as const;
const papers = [
  ["Белый", "#ffffff"],
  ["Кремовый", "#f6efdf"],
  ["Голубой", "#eaf4fb"],
  ["Мятный", "#edf5ee"],
] as const;

const seatsLabel = (t: Translate, count: number) =>
  t(plural(count, ["{count} место", "{count} места", "{count} мест"]), { count });

// The code version each table had when it was last printed from this browser. A table first
// seen counts as printed: whatever hangs on it now is its current code. A new code after that
// means the card on the table has to be printed again.
const printedKey = (venueID?: string) => `pocket.qr-printed.${venueID ?? "draft"}`;
const loadPrinted = (venueID?: string): Record<string, number> => {
  try {
    const raw = JSON.parse(window.localStorage.getItem(printedKey(venueID)) ?? "{}");
    return raw && typeof raw === "object" ? raw : {};
  } catch {
    return {};
  }
};
const savePrinted = (venueID: string | undefined, printed: Record<string, number>) => {
  try {
    window.localStorage.setItem(printedKey(venueID), JSON.stringify(printed));
  } catch {
    // Without storage the reminder lasts until the dialog closes.
  }
};

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (value: T) => void;
}) {
  return (
    <div className="qr-field">
      <span>{label}</span>
      <div className="qr-segmented" role="group" aria-label={label}>
        {options.map((option) => (
          <button
            type="button"
            key={option.value}
            aria-pressed={value === option.value}
            onClick={() => onChange(option.value)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  );
}

function Palette({
  label,
  customLabel,
  value,
  swatches,
  onChange,
}: {
  label: string;
  customLabel: string;
  value: string;
  swatches: ReadonlyArray<readonly [string, string]>;
  onChange: (value: string) => void;
}) {
  const { t } = useI18n();
  const known = swatches.some(([, hex]) => hex === value.toLowerCase());
  return (
    <div className="qr-field">
      <span>{label}</span>
      <div className="qr-swatches" role="group" aria-label={label}>
        {swatches.map(([name, hex]) => (
          <button
            type="button"
            key={hex}
            aria-label={t(name)}
            aria-pressed={value.toLowerCase() === hex}
            style={{ background: hex }}
            onClick={() => onChange(hex)}
          />
        ))}
        <label
          className={`qr-custom-color ${known ? "" : "on"}`}
          title={customLabel}
          style={known ? undefined : { ["--custom" as string]: value }}
        >
          <input
            type="color"
            value={value}
            aria-label={customLabel}
            onChange={(event) => onChange(event.target.value)}
          />
        </label>
      </div>
    </div>
  );
}

// The venue's table QR codes in two tabs: the tables, each with its code and what to do with
// it, and the look every code shares. `initialTable` opens on that table.
export function QrCodesDialog({
  venueID,
  venueName,
  halls,
  initialTable,
  onClose,
  notify,
}: {
  venueID?: string;
  venueName: string;
  halls: Hall[];
  initialTable?: string;
  onClose: () => void;
  notify: (message: string) => void;
}) {
  const { t } = useI18n();
  const { confirm } = useConfirm();
  const tables = useMemo(() => halls.flatMap((hall) => hall.tables), [halls]);
  const hallOf = (id: string) => halls.find((hall) => hall.tables.some((table) => table.id === id));
  const [tab, setTab] = useState<"tables" | "look">("tables");
  const [codes, setCodes] = useState<Record<string, TableQRCode>>({});
  const [printed, setPrinted] = useState<Record<string, number>>(() => loadPrinted(venueID));
  const [style, setStyle] = useState<QRStyle>(() => loadQRStyle(venueID));
  const [selectedID, setSelectedID] = useState(
    tables.find((table) => table.id === initialTable)?.id ?? tables[0]?.id ?? "",
  );
  const [previewIndex, setPreviewIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const change = (patch: Partial<QRStyle>) => setStyle((current) => ({ ...current, ...patch }));
  useEffect(() => saveQRStyle(venueID, style), [venueID, style]);
  useEffect(() => savePrinted(venueID, printed), [venueID, printed]);

  const tableIDs = tables.map((table) => table.id).join("\n");
  useEffect(() => {
    let active = true;
    if (!venueID) return;
    Promise.all(
      tableIDs
        .split("\n")
        .filter(Boolean)
        .map(async (id) => [id, localQRCode(await issueTableQR(venueID, id))] as const),
    )
      .then((entries) => {
        if (!active) return;
        setCodes(Object.fromEntries(entries));
        setPrinted((current) => {
          const next = { ...current };
          for (const [id, qr] of entries) next[id] ??= qr.version;
          return next;
        });
      })
      .catch(() => {
        if (active)
          setError("Не удалось загрузить QR-коды. Сохраните план зала и попробуйте снова.");
      });
    return () => {
      active = false;
    };
  }, [venueID, tableIDs]);

  const needsReprint = (id: string) =>
    Boolean(codes[id]) && printed[id] !== undefined && printed[id] < codes[id].version;
  const reprint = tables.filter((table) => needsReprint(table.id));
  const ready = tables.length > 0 && tables.every((table) => codes[table.id]);

  const symbols = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(codes).map(([id, qr]) => [id, svgDataURL(qrSymbolSVG(qr.url, style, 232))]),
      ),
    [codes, style],
  );
  const artwork = (id: string) =>
    qrArtworkSVG({ url: codes[id].url, style, venueName, ...qrCardText(t, id) });

  // Prints the chosen tables from a hidden frame, two to a row, and remembers their codes as
  // the ones now on the tables.
  const print = (ids: string[]) => {
    const list = ids.filter((id) => codes[id]);
    if (!list.length) return;
    const frame = document.createElement("iframe");
    frame.setAttribute("aria-hidden", "true");
    frame.style.cssText = "position:fixed;width:0;height:0;border:0;opacity:0";
    document.body.append(frame);
    const doc = frame.contentDocument;
    if (!doc || !frame.contentWindow) {
      frame.remove();
      return;
    }
    const items = list
      .map((id) => {
        const label = style.frame === "none" ? `<p>${t("Стол {number}", { number: id })}</p>` : "";
        return `<figure><img src="${svgDataURL(artwork(id))}" alt="">${label}</figure>`;
      })
      .join("");
    doc.open();
    doc.write(
      `<!doctype html><html><head><meta charset="utf-8"><title>${venueName}</title><style>` +
        "@page{margin:12mm}body{margin:0;font-family:system-ui,sans-serif}" +
        "main{display:grid;grid-template-columns:repeat(2,1fr);gap:10mm}" +
        "figure{margin:0;break-inside:avoid;display:grid;justify-items:center;gap:2mm}" +
        "img{width:100%;max-width:80mm}p{margin:0;font-size:16pt;font-weight:700}" +
        `</style></head><body><main>${items}</main></body></html>`,
    );
    doc.close();
    void Promise.all(
      Array.from(doc.images).map((image) =>
        image.complete ? null : new Promise((done) => (image.onload = image.onerror = done)),
      ),
    ).then(() => {
      frame.contentWindow?.print();
      window.setTimeout(() => frame.remove(), 1000);
    });
    setPrinted((current) => ({
      ...current,
      ...Object.fromEntries(list.map((id) => [id, codes[id].version])),
    }));
  };

  const download = (ids: string[]) => {
    void ids
      .reduce(
        (previous, id) =>
          previous.then(() => downloadTableQr(venueName, id, venueID, codes[id], { style, t })),
        Promise.resolve(),
      )
      .then(() =>
        notify(
          ids.length === 1
            ? t("QR-код стола {number} скачан", { number: ids[0] })
            : t("Скачано картинок: {count}", { count: ids.length }),
        ),
      )
      .catch(() => notify(t("Не удалось скачать QR-код")));
  };

  // A new code turns the old card on the table off, so it asks first.
  const regenerate = async (id: string) => {
    if (!venueID || busy) return;
    const accepted = await confirm({
      title: t("Выпустить новый код для стола {number}?", { number: id }),
      description: t(
        "Старая табличка перестанет работать сразу. Новую нужно будет распечатать и поставить на стол.",
      ),
      confirmLabel: t("Новый код"),
      cancelLabel: t("Оставить"),
    });
    if (!accepted) return;
    setBusy(true);
    setError("");
    try {
      const qr = localQRCode(await issueTableQR(venueID, id, true));
      setCodes((current) => ({ ...current, [id]: qr }));
      notify(t("Стол {number}: новый код. Старая табличка больше не работает", { number: id }));
    } catch {
      setError("Не удалось загрузить QR-коды. Сохраните план зала и попробуйте снова.");
    } finally {
      setBusy(false);
    }
  };

  const selected = tables.find((table) => table.id === selectedID) ?? tables[0];
  const selectedQR = selected ? codes[selected.id] : undefined;
  const selectedNeeds = selected ? needsReprint(selected.id) : false;
  const previewTable = tables[previewIndex % Math.max(1, tables.length)];
  const preview =
    previewTable && codes[previewTable.id] ? svgDataURL(artwork(previewTable.id)) : "";
  const issue = qrContrastIssue(style);
  const ink = qrCardInk(style);
  const hallsLabel = t(plural(halls.length, ["{count} зале", "{count} залах", "{count} залах"]), {
    count: halls.length,
  });
  const tablesLabel = t(
    plural(tables.length, ["{count} стол", "{count} стола", "{count} столов"]),
    {
      count: tables.length,
    },
  );

  return (
    <div className="preview-backdrop" onMouseDown={onClose}>
      <section
        className="qr-editor"
        role="dialog"
        aria-modal="true"
        aria-label={t("QR-коды столов")}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header className="qr-editor-head">
          <div>
            <span>{t("QR-коды столов")}</span>
            <h2>{venueName}</h2>
            <p>
              {t("После сканирования гость видит меню, а заказ и счёт сами привязываются к столу.")}
            </p>
          </div>
          <button type="button" aria-label={t("Закрыть QR-коды")} onClick={onClose}>
            <X size={20} />
          </button>
        </header>
        <div className="qr-editor-tabs" role="tablist">
          {(
            [
              ["tables", t("Столы")],
              ["look", t("Вид")],
            ] as const
          ).map(([key, label]) => (
            <button
              type="button"
              role="tab"
              key={key}
              aria-selected={tab === key}
              onClick={() => setTab(key)}
            >
              {label}
            </button>
          ))}
        </div>
        {error && (
          <p className="form-error qr-editor-error" role="alert">
            {t(error)}
          </p>
        )}

        {tab === "tables" ? (
          <>
            <div className="qr-editor-body">
              <div className="qr-tables">
                {reprint.length > 0 && (
                  <div className="qr-reprint" role="status">
                    <i aria-hidden="true" />
                    <span>
                      <b>
                        {t(
                          plural(reprint.length, [
                            "{count} табличку нужно перепечатать",
                            "{count} таблички нужно перепечатать",
                            "{count} табличек нужно перепечатать",
                          ]),
                          { count: reprint.length },
                        )}
                      </b>{" "}
                      ·{" "}
                      {reprint.map((table) => t("стол {number}", { number: table.id })).join(", ")}
                    </span>
                    <button type="button" onClick={() => print(reprint.map((table) => table.id))}>
                      <Printer size={18} />
                      {t("Распечатать")}
                    </button>
                  </div>
                )}
                {halls
                  .filter((hall) => hall.tables.length)
                  .map((hall) => (
                    <section className="qr-hall" key={hall.name}>
                      <h3>
                        {t(hall.name)} <span>{hall.tables.length}</span>
                      </h3>
                      <div className="qr-hall-grid">
                        {hall.tables.map((table) => (
                          <button
                            type="button"
                            key={table.id}
                            className="qr-table"
                            aria-pressed={table.id === selected?.id}
                            aria-label={t("Стол {number}", { number: table.id })}
                            onClick={() => setSelectedID(table.id)}
                          >
                            {codes[table.id] ? (
                              <Image
                                unoptimized
                                src={symbols[table.id]}
                                width={96}
                                height={96}
                                alt=""
                              />
                            ) : (
                              <span className="qr-placeholder">
                                <QrCode size={56} strokeWidth={1.3} />
                              </span>
                            )}
                            <span>
                              <strong>{t("Стол {number}", { number: table.id })}</strong>
                              <small>{seatsLabel(t, table.seats)}</small>
                            </span>
                            {needsReprint(table.id) && (
                              <i className="qr-table-flag" title={t("Нужно перепечатать")} />
                            )}
                          </button>
                        ))}
                      </div>
                    </section>
                  ))}
              </div>
              {selected && (
                <aside
                  className="qr-detail"
                  aria-label={t("Стол {number}", { number: selected.id })}
                >
                  <div className="qr-detail-body">
                    <header>
                      <div>
                        <strong>{t("Стол {number}", { number: selected.id })}</strong>
                        <span>
                          {seatsLabel(t, selected.seats)}
                          {hallOf(selected.id) && ` · ${t(hallOf(selected.id)!.name)}`}
                        </span>
                      </div>
                      {selectedQR && (
                        <span className={`qr-status ${selectedNeeds ? "reprint" : "ok"}`}>
                          <i aria-hidden="true" />
                          {selectedNeeds ? t("Перепечатать") : t("Работает")}
                        </span>
                      )}
                    </header>
                    <div className="qr-detail-code">
                      {selectedQR ? (
                        <Image
                          unoptimized
                          src={symbols[selected.id]}
                          width={232}
                          height={232}
                          alt={t("QR-код стола {number}", { number: selected.id })}
                        />
                      ) : (
                        <QrCode size={96} strokeWidth={1.2} />
                      )}
                    </div>
                    <div className="qr-detail-actions">
                      <button
                        type="button"
                        disabled={!selectedQR}
                        aria-label={t("Скачать QR-код стола {number} в PNG", {
                          number: selected.id,
                        })}
                        onClick={() => download([selected.id])}
                      >
                        <Download size={20} />
                        PNG
                      </button>
                      <button
                        type="button"
                        disabled={!selectedQR}
                        aria-label={t("Распечатать стол {number}", { number: selected.id })}
                        onClick={() => print([selected.id])}
                      >
                        <Printer size={20} />
                        {t("Печать")}
                      </button>
                      {selectedQR ? (
                        <a
                          href={selectedQR.url}
                          target="_blank"
                          rel="noreferrer"
                          aria-label={t("Открыть меню стола")}
                        >
                          <ExternalLink size={20} />
                          {t("Меню")}
                        </a>
                      ) : (
                        <span aria-hidden="true" />
                      )}
                    </div>
                    {selectedQR && (
                      <small className="qr-detail-version">
                        {t("Версия {number}", { number: selectedQR.version })}
                      </small>
                    )}
                  </div>
                  <footer>
                    <span>{t("Табличку украли или испортили?")}</span>
                    <button
                      type="button"
                      disabled={!selectedQR || busy}
                      onClick={() => void regenerate(selected.id)}
                    >
                      {t("Новый код")}
                    </button>
                  </footer>
                </aside>
              )}
            </div>
            <footer className="qr-editor-foot">
              <span>{t("{tables} в {halls}", { tables: tablesLabel, halls: hallsLabel })}</span>
              <button
                type="button"
                className="qr-foot-secondary"
                disabled={!ready}
                onClick={() => download(tables.map((table) => table.id))}
              >
                <Download size={18} />
                {t("Все картинки PNG")}
              </button>
              <button
                type="button"
                className="qr-foot-primary"
                disabled={!ready}
                onClick={() => print(tables.map((table) => table.id))}
              >
                <Printer size={18} />
                {t("Распечатать все")}
              </button>
            </footer>
          </>
        ) : (
          <div className="qr-editor-body">
            <aside className="qr-look">
              <Segmented
                label={t("Формат")}
                value={style.frame}
                options={[
                  { value: "card", label: t("Карточка на стол") },
                  { value: "none", label: t("Только код") },
                ]}
                onChange={(frame) => change({ frame })}
              />
              <Segmented
                label={t("Форма точек")}
                value={style.dots}
                options={[
                  { value: "square", label: t("Квадраты") },
                  { value: "rounded", label: t("Скруглённые") },
                  { value: "dots", label: t("Круги") },
                ]}
                onChange={(dots) => change({ dots })}
              />
              <Segmented
                label={t("Угловые метки")}
                value={style.corners}
                options={[
                  { value: "square", label: t("Прямые") },
                  { value: "rounded", label: t("Круглые") },
                ]}
                onChange={(corners) => change({ corners })}
              />
              <Palette
                label={t("Цвет кода")}
                customLabel={t("Свой цвет кода")}
                value={style.dark}
                swatches={inks}
                onChange={(dark) => change({ dark })}
              />
              <Palette
                label={t("Фон")}
                customLabel={t("Свой цвет фона")}
                value={style.light}
                swatches={papers}
                onChange={(light) => change({ light })}
              />
              {issue && (
                <p className="qr-warning" role="status">
                  <AlertTriangle size={18} aria-hidden="true" />
                  {issue === "inverted"
                    ? t("Код должен быть темнее фона, иначе не считается")
                    : t("Мало контраста — код может не считаться")}
                </p>
              )}
              <label className="qr-toggle">
                <span>{t("Логотип в центре")}</span>
                <input
                  type="checkbox"
                  checked={style.logo}
                  onChange={(event) => change({ logo: event.target.checked })}
                />
              </label>
            </aside>
            <div className="qr-stage">
              <div className="qr-stage-canvas">
                {preview ? (
                  style.frame === "card" ? (
                    <div className="qr-stage-card" style={{ background: style.light }}>
                      <span style={{ color: ink.muted }}>{venueName}</span>
                      <strong style={{ color: ink.text }}>
                        {t("Стол {number}", { number: previewTable.id })}
                      </strong>
                      <Image
                        unoptimized
                        src={svgDataURL(qrSymbolSVG(codes[previewTable.id].url, style, 220))}
                        width={220}
                        height={220}
                        alt={t("Предпросмотр QR-кода стола {number}", { number: previewTable.id })}
                      />
                      <small style={{ color: ink.muted }}>
                        {t("Наведите камеру — меню и оплата")}
                      </small>
                    </div>
                  ) : (
                    <div className="qr-stage-code" style={{ background: style.light }}>
                      <Image
                        unoptimized
                        src={svgDataURL(qrSymbolSVG(codes[previewTable.id].url, style, 260))}
                        width={260}
                        height={260}
                        alt={t("Предпросмотр QR-кода стола {number}", { number: previewTable.id })}
                      />
                    </div>
                  )
                ) : (
                  <QrCode size={96} strokeWidth={1.2} />
                )}
              </div>
              {tables.length > 1 && (
                <div className="qr-stage-nav">
                  <button
                    type="button"
                    aria-label={t("Предыдущий стол")}
                    onClick={() =>
                      setPreviewIndex((index) => (index + tables.length - 1) % tables.length)
                    }
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <span>
                    {t("Предпросмотр:")}{" "}
                    <b>{previewTable && t("Стол {number}", { number: previewTable.id })}</b>
                  </span>
                  <button
                    type="button"
                    aria-label={t("Следующий стол")}
                    onClick={() => setPreviewIndex((index) => (index + 1) % tables.length)}
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              )}
              <footer className="qr-editor-foot">
                <span>
                  {t("Применяется ко всем столам. Распечатанные коды продолжают работать.")}
                </span>
                <button
                  type="button"
                  className="qr-foot-quiet"
                  disabled={JSON.stringify(style) === JSON.stringify(defaultQRStyle)}
                  onClick={() => setStyle(defaultQRStyle)}
                >
                  {t("Вернуть по умолчанию")}
                </button>
                <button type="button" className="qr-foot-primary" onClick={() => setTab("tables")}>
                  {t("Готово")}
                </button>
              </footer>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
