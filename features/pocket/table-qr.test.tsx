import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { issueTableQR, type TableQRCode } from "../../lib/table-orders-api";
import { ConfirmProvider } from "./confirm-dialog";
import { QrCodesDialog } from "./floor/qr-codes-dialog";
import {
  defaultQRStyle,
  loadQRStyle,
  qrArtworkSVG,
  qrCardInk,
  qrContrastIssue,
  qrSymbolSVG,
} from "./floor/qr-style";
import { I18nProvider } from "./i18n";

vi.mock("../../lib/table-orders-api", () => ({ issueTableQR: vi.fn() }));

const code = (table: string, version = 1): TableQRCode => ({
  venue_id: "venue-a",
  table_id: `id-${table}`,
  table_identifier: table,
  version,
  currency: "EUR",
  ordering_enabled: true,
  url: `http://localhost:3001/ru/qr/token-${table}-${version}`,
});
const halls = [
  {
    name: "1 этаж",
    tables: [
      { id: "07", seats: 4, x: 0, y: 0, state: "free" as const },
      { id: "08", seats: 2, x: 0, y: 0, state: "free" as const },
    ],
  },
  { name: "Терраса", tables: [{ id: "21", seats: 5, x: 0, y: 0, state: "free" as const }] },
];
const notify = vi.fn();
const show = () =>
  render(
    <I18nProvider initialLocale="ru">
      <ConfirmProvider>
        <QrCodesDialog
          venueID="venue-a"
          venueName="Bistro"
          halls={halls}
          onClose={vi.fn()}
          notify={notify}
        />
      </ConfirmProvider>
    </I18nProvider>,
  );
const decoded = (node: HTMLElement) =>
  decodeURIComponent(String(node.getAttribute("src")).split(",")[1]);

beforeEach(() => {
  vi.clearAllMocks();
  window.localStorage.clear();
  vi.mocked(issueTableQR).mockImplementation(async (_venue, table, rotate) =>
    code(table, rotate ? 2 : 1),
  );
});

describe("Table QR codes", () => {
  it("groups the tables by hall and shows the chosen one with its actions", async () => {
    show();
    expect(await screen.findByAltText("QR-код стола 07")).toBeInTheDocument();
    await waitFor(() => expect(issueTableQR).toHaveBeenCalledTimes(3));
    const terrace = screen.getByRole("heading", { name: /Терраса/ }).closest("section")!;
    expect(within(terrace).getByRole("button", { name: "Стол 21" })).toBeInTheDocument();
    expect(screen.getByText("3 стола в 2 залах")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Стол 21" }));
    const detail = screen.getByRole("complementary", { name: "Стол 21" });
    expect(within(detail).getByText("5 мест · Терраса")).toBeInTheDocument();
    expect(within(detail).getByText("Работает")).toBeInTheDocument();
    expect(within(detail).getByRole("link", { name: "Открыть меню стола" })).toHaveAttribute(
      "href",
      code("21").url,
    );
  });

  it("issues a new code after confirmation and asks to reprint that card", async () => {
    show();
    await screen.findByAltText("QR-код стола 07");
    const detail = screen.getByRole("complementary", { name: "Стол 07" });
    fireEvent.click(within(detail).getByRole("button", { name: "Новый код" }));
    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText("Выпустить новый код для стола 07?")).toBeInTheDocument();
    await act(async () =>
      fireEvent.click(within(dialog).getByRole("button", { name: "Новый код" })),
    );
    expect(issueTableQR).toHaveBeenLastCalledWith("venue-a", "07", true);
    expect(notify).toHaveBeenCalledWith("Стол 07: новый код. Старая табличка больше не работает");
    expect(await within(detail).findByText("Перепечатать")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("1 табличку нужно перепечатать · стол 07");

    // Printing the card clears the reminder, and it stays cleared next time.
    fireEvent.click(
      within(screen.getByRole("status")).getByRole("button", { name: "Распечатать" }),
    );
    expect(screen.queryByText(/нужно перепечатать/)).not.toBeInTheDocument();
    expect(JSON.parse(window.localStorage.getItem("pocket.qr-printed.venue-a")!)).toMatchObject({
      "07": 2,
      "21": 1,
    });
  });

  it("styles every code from the look tab, keeps it for the venue and warns about poor contrast", async () => {
    const { unmount } = show();
    await screen.findByAltText("QR-код стола 07");
    fireEvent.click(screen.getByRole("tab", { name: "Вид" }));
    const preview = () => screen.getByAltText(/Предпросмотр QR-кода стола/);
    expect(screen.getByText("Наведите камеру — меню и оплата")).toBeInTheDocument();
    expect(decoded(preview())).toContain('fill="#17212b" fill-rule="evenodd"');

    fireEvent.click(screen.getByRole("button", { name: "Синий" }));
    fireEvent.click(
      within(screen.getByRole("group", { name: "Форма точек" })).getByRole("button", {
        name: "Круги",
      }),
    );
    fireEvent.click(screen.getByRole("checkbox", { name: "Логотип в центре" }));
    expect(decoded(preview())).toMatch(/fill="#2f74b5".*<circle/);
    expect(decoded(preview())).not.toContain("evenodd");

    fireEvent.click(screen.getByRole("button", { name: "Следующий стол" }));
    expect(preview()).toHaveAccessibleName("Предпросмотр QR-кода стола 08");
    fireEvent.click(screen.getByRole("button", { name: "Только код" }));
    expect(screen.queryByText("Наведите камеру — меню и оплата")).not.toBeInTheDocument();

    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Свой цвет фона"), { target: { value: "#0b1520" } });
    expect(screen.getByRole("status")).toHaveTextContent(
      "Код должен быть темнее фона, иначе не считается",
    );

    // The tables tab draws the codes in the same look.
    fireEvent.click(screen.getByRole("button", { name: "Готово" }));
    expect(decoded(screen.getByAltText("QR-код стола 07"))).toContain('fill="#0b1520"');

    unmount();
    expect(loadQRStyle("venue-a")).toEqual({
      dark: "#2f74b5",
      light: "#0b1520",
      dots: "dots",
      corners: "square",
      frame: "none",
      logo: false,
    });
    show();
    await screen.findByAltText("QR-код стола 07");
    fireEvent.click(screen.getByRole("tab", { name: "Вид" }));
    fireEvent.click(screen.getByRole("button", { name: "Вернуть по умолчанию" }));
    await waitFor(() => expect(loadQRStyle("venue-a")).toEqual(defaultQRStyle));
  });
});

describe("QR style", () => {
  it("measures contrast, picks card ink and refuses unreadable stored values", () => {
    expect(qrContrastIssue(defaultQRStyle)).toBeNull();
    expect(qrContrastIssue({ ...defaultQRStyle, dark: "#a0a0a0" })).toBe("low");
    expect(qrContrastIssue({ ...defaultQRStyle, dark: "#ffffff", light: "#000000" })).toBe(
      "inverted",
    );
    expect(qrCardInk({ ...defaultQRStyle, light: "#10202c" }).text).toBe("#ffffff");
    window.localStorage.setItem(
      "pocket.qr-style.v",
      JSON.stringify({ dark: "red", dots: "stars", logo: "yes", frame: "poster" }),
    );
    expect(loadQRStyle("v")).toEqual(defaultQRStyle);
  });

  it("puts Pocket's mark in the code's colour in the middle only when asked and escapes the card's words", () => {
    const url = code("07").url;
    expect(qrSymbolSVG(url, { ...defaultQRStyle, dark: "#2f7d55" }, 100)).toContain(
      'fill="#2f7d55" fill-rule="evenodd"',
    );
    expect(qrSymbolSVG(url, { ...defaultQRStyle, logo: false }, 100)).not.toContain("evenodd");
    const card = qrArtworkSVG({
      url,
      style: defaultQRStyle,
      venueName: "Tom & Jerry <Bar>",
      tableLabel: "Стол 07",
      caption: "Scan",
    });
    expect(card).toContain("Tom &amp; Jerry &lt;Bar&gt;");
    expect(card).not.toContain("<Bar>");
  });
});
