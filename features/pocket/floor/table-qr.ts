import { makeVenueSlug } from "../model";
import { issueTableQR, type TableQRCode } from "../../../lib/table-orders-api";
import { loadQRStyle, qrArtworkSVG, svgToPNG, type QRStyle } from "./qr-style";

export const localQRCode = (qr: TableQRCode): TableQRCode => {
  const url = new URL(qr.url);
  if (
    ["localhost", "127.0.0.1"].includes(url.hostname) &&
    !["localhost", "127.0.0.1"].includes(window.location.hostname)
  )
    url.hostname = window.location.hostname;
  return { ...qr, url: url.toString() };
};
// The words on a printed card, already translated.
export type QRCardText = { tableLabel: string; caption: string };
type Translate = (key: string, values?: Record<string, string | number>) => string;
export const qrCardText = (t: Translate, tableId: string): QRCardText => ({
  tableLabel: t("Стол {number}", { number: tableId }),
  caption: t("Наведите камеру — меню и оплата"),
});

const saveBlob = (blob: Blob, name: string) => {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = objectUrl;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
};

// Downloads the table's code as a PNG in the venue's style (the saved one unless given).
export const downloadTableQr = async (
  venueName: string,
  tableId: string,
  venueID?: string,
  existingQR?: TableQRCode,
  options: { style?: QRStyle; t?: Translate } = {},
) => {
  if (!venueID) throw new Error("Save the venue before generating a QR code");
  const qr = existingQR ?? localQRCode(await issueTableQR(venueID, tableId));
  const svg = qrArtworkSVG({
    url: qr.url,
    style: options.style ?? loadQRStyle(venueID),
    venueName,
    ...(options.t ? qrCardText(options.t, tableId) : { tableLabel: tableId, caption: "" }),
  });
  saveBlob(await svgToPNG(svg), `${makeVenueSlug(venueName)}-table-${tableId}-qr.png`);
};
