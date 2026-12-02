import QRCode from "qrcode";

// How a venue's table QR codes look. The link inside never changes with the style: it stays the
// table's token, so a reissued code keeps its look.
export type QRDots = "square" | "rounded" | "dots";
export type QRCorners = "square" | "rounded";
export type QRFrame = "none" | "card";
export type QRStyle = {
  dark: string;
  light: string;
  dots: QRDots;
  corners: QRCorners;
  frame: QRFrame;
  // Pocket's mark in the middle of the code.
  logo: boolean;
};

export const defaultQRStyle: QRStyle = {
  dark: "#17212b",
  light: "#ffffff",
  dots: "square",
  corners: "square",
  frame: "card",
  logo: true,
};

const storageKey = (venueID?: string) => `pocket.qr-style.${venueID ?? "draft"}`;
const isColor = (value: unknown): value is string =>
  typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value);
const oneOf = <T extends string>(value: unknown, options: readonly T[], fallback: T): T =>
  options.includes(value as T) ? (value as T) : fallback;

// The style lives in this browser, per venue. Anything unreadable falls back to the default.
export const loadQRStyle = (venueID?: string): QRStyle => {
  try {
    const raw = JSON.parse(window.localStorage.getItem(storageKey(venueID)) ?? "null");
    if (!raw || typeof raw !== "object") return defaultQRStyle;
    return {
      dark: isColor(raw.dark) ? raw.dark : defaultQRStyle.dark,
      light: isColor(raw.light) ? raw.light : defaultQRStyle.light,
      dots: oneOf(raw.dots, ["square", "rounded", "dots"], "square"),
      corners: oneOf(raw.corners, ["square", "rounded"], "square"),
      frame: oneOf(raw.frame, ["none", "card"], defaultQRStyle.frame),
      logo: typeof raw.logo === "boolean" ? raw.logo : defaultQRStyle.logo,
    };
  } catch {
    return defaultQRStyle;
  }
};

export const saveQRStyle = (venueID: string | undefined, style: QRStyle) => {
  try {
    window.localStorage.setItem(storageKey(venueID), JSON.stringify(style));
  } catch {
    // Storage is full or blocked: the style still applies until the dialog closes.
  }
};

const luminance = (hex: string) => {
  const channel = (offset: number) => {
    const value = parseInt(hex.slice(offset, offset + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
};

// What may keep a camera from reading the code: light dots on a dark background, or too little
// contrast between them.
export const qrContrastIssue = (style: QRStyle): "inverted" | "low" | null => {
  const dark = luminance(style.dark);
  const light = luminance(style.light);
  if (dark > light) return "inverted";
  return (light + 0.05) / (dark + 0.05) < 4 ? "low" : null;
};

const escapeXML = (value: string) =>
  value.replace(
    /[<>&"']/g,
    (char) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;", "'": "&apos;" })[char]!,
  );

// Pocket's mark, as in public/logo.svg.
const pocketMark =
  "M0.957882 13.037C7.62339 13.037 13.0268 7.44059 13.0268 0.537033C13.0268 0.357109 13.0232 0.178073 13.0159 0H19C22.3137 0 25 2.68629 25 6V19C25 22.3137 22.3137 25 19 25H6C2.68629 25 0 22.3137 0 19V12.9982C0.316029 13.0239 0.635479 13.037 0.957882 13.037Z";

// The quiet zone around the code, in modules. Scanners need it, so it is never dropped.
const quiet = 3;

// Draws the code as SVG in module units: the data modules in the chosen shape, the three corner
// eyes, and Pocket's mark on a cleared patch in the middle (level H recovers up to 30% of the
// code).
// With `at`, the code is placed inside a larger drawing.
export const qrSymbolSVG = (
  url: string,
  style: QRStyle,
  pixels: number,
  at?: { x: number; y: number },
) => {
  const { modules } = QRCode.create(url, { errorCorrectionLevel: "H" });
  const size = modules.size;
  const total = size + quiet * 2;
  const eye = (row: number, col: number) =>
    (row < 7 && col < 7) || (row < 7 && col >= size - 7) || (row >= size - 7 && col < 7);
  // An odd number of modules, about a fifth of the code, plus one module of clearance.
  const logoSize = style.logo ? Math.round(size * 0.22) | 1 : 0;
  const logoStart = (size - logoSize) / 2;
  const underLogo = (row: number, col: number) =>
    logoSize > 0 &&
    row >= logoStart - 1 &&
    row < logoStart + logoSize + 1 &&
    col >= logoStart - 1 &&
    col < logoStart + logoSize + 1;

  const parts: string[] = [];
  let path = "";
  for (let row = 0; row < size; row += 1) {
    for (let col = 0; col < size; col += 1) {
      if (!modules.get(row, col) || eye(row, col) || underLogo(row, col)) continue;
      const x = col + quiet;
      const y = row + quiet;
      if (style.dots === "square") path += `M${x} ${y}h1v1h-1z`;
      else if (style.dots === "dots")
        parts.push(`<circle cx="${x + 0.5}" cy="${y + 0.5}" r="0.42"/>`);
      else
        parts.push(`<rect x="${x + 0.06}" y="${y + 0.06}" width="0.88" height="0.88" rx="0.32"/>`);
    }
  }
  if (path) parts.unshift(`<path d="${path}"/>`);

  const round = style.corners === "rounded";
  const eyes = [
    [0, 0],
    [0, size - 7],
    [size - 7, 0],
  ]
    .map(([row, col]) => {
      const x = col + quiet;
      const y = row + quiet;
      return (
        `<rect x="${x}" y="${y}" width="7" height="7" rx="${round ? 2.2 : 0}"/>` +
        `<rect x="${x + 1}" y="${y + 1}" width="5" height="5" rx="${round ? 1.5 : 0}" fill="${style.light}"/>` +
        `<rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="${round ? 1 : 0}"/>`
      );
    })
    .join("");

  // The mark is drawn on a 25-unit square; it takes the code's colour.
  const logo = !logoSize
    ? ""
    : `<rect x="${logoStart + quiet - 0.5}" y="${logoStart + quiet - 0.5}" width="${logoSize + 1}" height="${logoSize + 1}" rx="1.2" fill="${style.light}"/>` +
      `<path transform="translate(${logoStart + quiet} ${logoStart + quiet}) scale(${logoSize / 25})" fill="${style.dark}" fill-rule="evenodd" d="${pocketMark}"/>`;

  return (
    `<svg xmlns="http://www.w3.org/2000/svg"${at ? ` x="${at.x}" y="${at.y}"` : ""} viewBox="0 0 ${total} ${total}" width="${pixels}" height="${pixels}" shape-rendering="${style.dots === "square" ? "crispEdges" : "geometricPrecision"}">` +
    `<rect width="${total}" height="${total}" fill="${style.light}"/>` +
    `<g fill="${style.dark}">${parts.join("")}${eyes}</g>${logo}</svg>`
  );
};

// Text on the card follows the background: dark on light paper, white on dark.
export const qrCardInk = (style: QRStyle) =>
  luminance(style.light) < 0.3
    ? { text: "#ffffff", muted: "rgba(255,255,255,0.75)" }
    : { text: "#17212b", muted: "#52616d" };

// The file a venue prints: the bare code, or a card with the venue, the table and a caption.
export const qrArtworkSVG = ({
  url,
  style,
  venueName,
  tableLabel,
  caption,
}: {
  url: string;
  style: QRStyle;
  venueName: string;
  tableLabel: string;
  caption: string;
}) => {
  if (style.frame === "none") return qrSymbolSVG(url, style, 768);
  const ink = qrCardInk(style);
  const font =
    "font-family=\"system-ui,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif\"";
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 760" width="600" height="760">` +
    `<rect x="1" y="1" width="598" height="758" rx="28" fill="${style.light}" stroke="#e3e6ea" stroke-width="2"/>` +
    `<text x="300" y="78" text-anchor="middle" ${font} font-size="26" font-weight="600" fill="${ink.muted}">${escapeXML(venueName)}</text>` +
    `<text x="300" y="150" text-anchor="middle" ${font} font-size="58" font-weight="700" fill="${ink.text}">${escapeXML(tableLabel)}</text>` +
    qrSymbolSVG(url, style, 440, { x: 80, y: 186 }) +
    `<text x="300" y="694" text-anchor="middle" ${font} font-size="26" fill="${ink.muted}">${escapeXML(caption)}</text>` +
    `</svg>`
  );
};

export const svgDataURL = (svg: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

// Rasterises an artwork for the PNG download, at twice its drawn size.
export const svgToPNG = (svg: string, scale = 2): Promise<Blob> =>
  new Promise((resolve, reject) => {
    const image = new window.Image();
    image.onerror = () => reject(new Error("unreadable svg"));
    image.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = image.naturalWidth * scale;
      canvas.height = image.naturalHeight * scale;
      const context = canvas.getContext("2d");
      if (!context) return reject(new Error("no canvas"));
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("no png"))), "image/png");
    };
    image.src = svgDataURL(svg);
  });
