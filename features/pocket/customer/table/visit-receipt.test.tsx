import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { APIError } from "../../../../lib/api-client";
import { getTableReceipt, type TableReceipt } from "../../../../lib/table-orders-api";
import { I18nProvider } from "../../i18n";
import { VisitReceipt } from "./visit-receipt";

vi.mock("../../../../lib/table-orders-api", () => ({ getTableReceipt: vi.fn() }));

const receipt: TableReceipt = {
  number: "AB12-CD34",
  venue_name: "Pocket Bistro",
  venue_address: "Hlavná 1, Bratislava",
  timezone: "Europe/Bratislava",
  seller: {
    name: "Bistro s.r.o.",
    address: "Dlhá 2, Košice",
    ico: "36421928",
    dic: "2021234567",
    ic_dph: "",
  },
  table_identifier: "07",
  currency: "EUR",
  opened_at: "2026-11-08T12:00:00Z",
  paid_at: "2026-11-08T13:30:00Z",
  method: "card",
  items: [{ name: "Паста", quantity: 2, unit_price_minor: 1200, total_minor: 2400 }],
  subtotal_minor: 2400,
  tip_minor: 240,
  tax_minor: 0,
  service_fee_minor: 0,
  total_minor: 2640,
};
const onClose = vi.fn();
const show = () =>
  render(
    <I18nProvider initialLocale="ru">
      <VisitReceipt billID="visit" onClose={onClose} />
    </I18nProvider>,
  );
beforeEach(() => {
  vi.clearAllMocks();
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
  };
});

it("shows the paid visit with the seller and the venue's local time", async () => {
  vi.mocked(getTableReceipt).mockResolvedValue(receipt);
  window.print = vi.fn();
  show();
  expect(await screen.findByText("AB12-CD34")).toBeInTheDocument();
  expect(screen.getByText("Итого").nextElementSibling).toHaveTextContent("26,40");
  expect(screen.getByText("Чаевые").nextElementSibling).toHaveTextContent("2,40");
  expect(screen.getByText("Способ оплаты").nextElementSibling).toHaveTextContent("Картой");
  expect(screen.getByText("Оплачено", { selector: "dt" }).nextElementSibling).toHaveTextContent(
    /8 нояб\..*14:30/,
  );
  expect(screen.getByText("IČO: 36421928")).toBeInTheDocument();
  expect(screen.queryByText(/IČ DPH/)).not.toBeInTheDocument();
  expect(screen.queryByText("Налог")).not.toBeInTheDocument();
  expect(screen.getByText(/Не является налоговым документом/)).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Распечатать или сохранить" }));
  fireEvent.click(screen.getByRole("button", { name: "Сохранить как PDF" }));
  expect(window.print).toHaveBeenCalledTimes(2);
  fireEvent.click(screen.getByRole("button", { name: "Закрыть" }));
  expect(onClose).toHaveBeenCalled();
});
it("leaves the seller out when the company is not filled in", async () => {
  vi.mocked(getTableReceipt).mockResolvedValue({ ...receipt, seller: null });
  show();
  await screen.findByText("AB12-CD34");
  expect(screen.queryByText("Продавец")).not.toBeInTheDocument();
});
it("explains why another guest has no receipt, and retries a failed load", async () => {
  vi.mocked(getTableReceipt).mockRejectedValueOnce(new APIError("not_found", "", 404));
  const { unmount } = show();
  expect(await screen.findByText(/Чек виден только с телефона/)).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Повторить" })).not.toBeInTheDocument();
  unmount();
  vi.mocked(getTableReceipt)
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce(receipt);
  show();
  fireEvent.click(await screen.findByRole("button", { name: "Повторить" }));
  expect(await screen.findByText("AB12-CD34")).toBeInTheDocument();
});
