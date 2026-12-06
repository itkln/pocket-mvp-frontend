import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import DishApp from "../../../shared/dish-app";
import { TableBillPage, TableHomePage } from "../../../shared/dish-screens";
import { getCurrentUser } from "../../../lib/auth-api";
import { APIError } from "../../../lib/api-client";
import {
  getPublicVenue,
  getPublicVenueMenu,
  type PublicMenuCategory,
  type PublicVenue,
} from "../../../lib/public-catalog-api";
import {
  callTableStaff,
  getTableBill,
  getTableReceipt,
  getVenueOrderHistory,
  resolveTableQR,
  type TableBill,
  type TableReceipt,
} from "../../../lib/table-orders-api";
import { I18nProvider, translate } from "../i18n";

const { push, replace, segment } = vi.hoisted(() => ({
  push: vi.fn(),
  replace: vi.fn(),
  segment: { current: null as string | null },
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace }),
  usePathname: () => "/ru/qr/test-token",
  useSearchParams: () => new URLSearchParams(),
  useSelectedLayoutSegment: () => segment.current,
}));
vi.mock("../../../lib/auth-api", () => ({ getCurrentUser: vi.fn(), logout: vi.fn() }));
vi.mock("../../../lib/table-orders-api", () => ({
  resolveTableQR: vi.fn(),
  getTableBill: vi.fn(),
  callTableStaff: vi.fn(),
  getTableReceipt: vi.fn(),
  getVenueOrderHistory: vi.fn(),
}));
vi.mock("../../../lib/public-catalog-api", async (original) => ({
  ...(await original<object>()),
  getPublicVenue: vi.fn(),
  getPublicVenueMenu: vi.fn(),
}));
const venue = {
  id: "venue",
  name: "Pocket Bistro",
  logo_url: "/logo.svg",
  image_url: "/cover.jpg",
} as PublicVenue;
const bill: TableBill = {
  id: "visit",
  venue_id: "venue",
  table_id: "table",
  status: "open",
  currency: "EUR",
  opened_at: "2026-11-08T12:00:00Z",
  subtotal_minor: 3100,
  tip_minor: 200,
  tax_minor: 100,
  service_fee_minor: 50,
  total_minor: 3450,
  items: [
    {
      order_id: "one",
      order_number: 1,
      menu_item_id: "pasta",
      name: "Паста",
      quantity: 2,
      unit_price_minor: 1200,
      total_minor: 2600,
    },
    {
      order_id: "two",
      order_number: 2,
      name: "Кофе",
      quantity: 1,
      unit_price_minor: 500,
      total_minor: 500,
    },
  ],
};
// The payment method is picked in a sheet opened from the «Оплатить через» row.
const openMethods = async () => {
  fireEvent.click(await screen.findByRole("button", { name: /^Оплатить через/ }));
  return within(screen.getByRole("dialog", { name: "Оплатить через" }));
};
// Choosing cash and «Оплатить» calls the staff to settle.
const payCash = async () => {
  fireEvent.click((await openMethods()).getByRole("radio", { name: /Наличными официанту/ }));
  fireEvent.click(screen.getByRole("button", { name: /^Оплатить \d/ }));
};
const show = (billPage = false) => {
  segment.current = billPage ? "bill" : null;
  return render(
    <I18nProvider initialLocale="ru">
      <DishApp qrToken="test-token">{billPage ? <TableBillPage /> : <TableHomePage />}</DishApp>
    </I18nProvider>,
  );
};
beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getTableReceipt).mockReset().mockRejectedValue(new Error("no receipt"));
  localStorage.clear();
  sessionStorage.clear();
  window.matchMedia = vi.fn().mockImplementation(() => ({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  }));
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
  };
  vi.mocked(getCurrentUser).mockRejectedValue(new Error("unauthenticated"));
  vi.mocked(resolveTableQR).mockResolvedValue({
    venue_id: "venue",
    table_id: "table",
    table_identifier: "07",
    version: 1,
    currency: "EUR",
    ordering_enabled: true,
  });
  vi.mocked(getPublicVenue).mockResolvedValue(venue);
  vi.mocked(getPublicVenueMenu).mockResolvedValue([
    { id: "mains", name: "Основные", items: [{ id: "pasta", image_url: "/pasta.jpg" }] },
  ] as PublicMenuCategory[]);
  vi.mocked(getTableBill).mockResolvedValue(null);
});
it("opens a public QR landing with venue, table, both actions and the table's empty total", async () => {
  show();
  expect(await screen.findByRole("heading", { name: "Pocket Bistro" })).toBeInTheDocument();
  // The table chip (computers) and the table line under the name (phones).
  expect(screen.getAllByText("Стол 07")).toHaveLength(2);
  // The phone's venue block: info and reviews open from it.
  const block = within(screen.getByRole("region", { name: "Pocket Bistro" }));
  expect(block.getByRole("button", { name: "Информация" })).toBeInTheDocument();
  expect(block.getByRole("button", { name: /Отзывы/ })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /Оплатить счёт/ })).toHaveAttribute(
    "href",
    "/ru/qr/test-token/bill",
  );
  expect(screen.getByRole("link", { name: /Заказать за стол/ })).toHaveAttribute(
    "href",
    "/ru/qr/test-token/menu",
  );
  const total = within(screen.getByRole("region", { name: "Общий счёт" }));
  expect(await total.findByText("Пока нет заказов")).toBeInTheDocument();
  expect(getTableBill).toHaveBeenCalledWith("test-token", expect.any(AbortSignal));
  expect(callTableStaff).not.toHaveBeenCalled();
  expect(replace).not.toHaveBeenCalled();
});
it("shows the table's running total on the table home", async () => {
  vi.mocked(getTableBill).mockResolvedValue(bill);
  show();
  const total = within(await screen.findByRole("region", { name: "Общий счёт" }));
  expect(await total.findByText("34,50 €")).toBeInTheDocument();
  expect(total.getByText("3 блюда")).toBeInTheDocument();
});
it("counts a signed-in guest's orders on the History tile and opens the history", async () => {
  vi.mocked(getCurrentUser).mockResolvedValue({
    id: "guest",
    email: "guest@example.com",
    first_name: "Гость",
    last_name: "",
    role: "customer",
    capabilities: ["customer"],
  });
  vi.mocked(getVenueOrderHistory).mockResolvedValue({
    scope_key: "guest",
    scope: "account",
    orders: [
      {
        id: "order-12",
        number: 12,
        status: "served",
        table_identifier: "07",
        total_minor: 2600,
        currency: "EUR",
        notes: "",
        created_at: new Date().toISOString(),
        items: [{ menu_item_id: "pasta", name: "Паста", quantity: 2, unit_price_minor: 1300 }],
      },
    ],
  });
  show();
  const tile = await screen.findByRole("button", { name: /История заказов/ });
  await waitFor(() => expect(tile).toHaveTextContent("1 заказ"));
  fireEvent.click(tile);
  expect(
    await within(await screen.findByRole("dialog", { name: "История заказов" })).findByRole(
      "button",
      { name: /12/ },
    ),
  ).toBeInTheDocument();
});
it("opens the order history from the table home and asks a guest to sign in first", async () => {
  show();
  fireEvent.click(await screen.findByRole("button", { name: /История заказов/ }));
  const history = within(await screen.findByRole("dialog", { name: "История заказов" }));
  expect(history.getByText("Войдите, чтобы увидеть заказы")).toBeInTheDocument();
  fireEvent.click(history.getByRole("button", { name: "Войти" }));
  expect(push).toHaveBeenCalledWith("/ru/login?returnTo=%2Fru%2Fqr%2Ftest-token");
});
it("changes language while retaining QR context and a stored cart", async () => {
  const draft = JSON.stringify({ quantities: { pasta: 2 }, notes: "Без лука" });
  sessionStorage.setItem("pocket:table-cart:test-token", draft);
  show();
  await screen.findByRole("heading", { name: "Pocket Bistro" });
  fireEvent.click(
    within(screen.getByRole("navigation", { name: "Навигация" })).getByRole("button", {
      name: "Язык интерфейса",
    }),
  );
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name: "English" }));
  expect(replace).toHaveBeenCalledWith("/en/qr/test-token", { scroll: false });
  expect(screen.getByRole("link", { name: /Pay the bill/ })).toHaveAttribute(
    "href",
    "/en/qr/test-token/bill",
  );
  expect(sessionStorage.getItem("pocket:table-cart:test-token")).toBe(draft);
});
it("shows an empty bill with menu and return links", async () => {
  show(true);
  expect(await screen.findByRole("heading", { name: "Пока нет заказов" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Открыть меню" })).toHaveAttribute(
    "href",
    "/ru/qr/test-token/menu",
  );
  expect(screen.getByRole("link", { name: "Назад к столу" })).toHaveAttribute(
    "href",
    "/ru/qr/test-token",
  );
  expect(getTableBill).toHaveBeenCalledWith("test-token", expect.any(AbortSignal));
  expect(replace).not.toHaveBeenCalled();
});
it("renders all guests' items and authoritative totals, then clears the settled visit on refresh", async () => {
  vi.mocked(getTableBill).mockResolvedValueOnce(bill).mockResolvedValueOnce(null);
  show(true);
  const region = within(await screen.findByRole("region", { name: "Общий счёт" }));
  expect(region.getByText("Паста")).toBeInTheDocument();
  expect(region.getByText("Кофе")).toBeInTheDocument();
  expect(region.getByText(/26,00/)).toBeInTheDocument();
  expect(region.getByText("Итого").nextElementSibling).toHaveTextContent("34,50");
  // Dishes still on the menu show their photo; the others keep a placeholder.
  await waitFor(() =>
    expect(region.getByText("Паста").closest("li")?.querySelector("span")).toHaveStyle({
      backgroundImage: 'url("/pasta.jpg")',
    }),
  );
  expect(
    region.queryByText("Для оплаты обратитесь к сотруднику заведения."),
  ).not.toBeInTheDocument();
  await act(async () => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await screen.findByRole("heading", { name: "Счёт закрыт" });
  expect(screen.queryByText("Паста")).not.toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /^Оплатить через/ })).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Открыть меню" })).toBeInTheDocument();
});
it("keeps the last bill on a failed refresh, says the connection dropped and retries", async () => {
  vi.mocked(getTableBill)
    .mockResolvedValueOnce(bill)
    .mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce({
      ...bill,
      total_minor: 3950,
      items: [...bill.items, { ...bill.items[1], order_id: "three", order_number: 3 }],
    });
  show(true);
  await screen.findByText("Паста");
  fireEvent.click(screen.getByRole("button", { name: "Обновить счёт" }));
  const alert = await screen.findByRole("alert");
  expect(alert).toHaveTextContent("Не удалось обновить счёт");
  expect(alert).toHaveTextContent("Показан счёт на");
  expect(screen.getByText("Паста")).toBeInTheDocument();
  fireEvent.click(within(alert).getByRole("button", { name: "Повторить" }));
  // Another guest's order shows up with the server's new total.
  await waitFor(() =>
    expect(screen.getByText("Итого").nextElementSibling).toHaveTextContent("39,50"),
  );
  expect(screen.getAllByText("Кофе")).toHaveLength(1);
  expect(screen.getByText(/^2 × 5,00/)).toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
});
it("calls the staff to settle, shows the call and does not treat it as a payment", async () => {
  const called = { ...bill, payment_requested_at: "2026-11-08T12:30:00Z" };
  vi.mocked(getTableBill).mockResolvedValue(bill);
  vi.mocked(callTableStaff).mockResolvedValue(called);
  show(true);
  await payCash();
  expect(callTableStaff).toHaveBeenCalledWith("test-token", { mode: "none" });
  const panel = await screen.findByRole("status");
  expect(panel).toHaveTextContent("Сотрудник уже идёт");
  expect(panel).toHaveTextContent("К оплате 34,50");
  expect(screen.queryByRole("button", { name: /^Оплатить через/ })).not.toBeInTheDocument();
  // The bill is still open: it keeps its dishes until the staff confirms the payment.
  expect(screen.getByText("Паста")).toBeInTheDocument();
});
it("shows the payment method mock-up: four options in a sheet, split and pay once a method is chosen", async () => {
  vi.mocked(getTableBill).mockResolvedValue(bill);
  show(true);
  expect(await screen.findByRole("button", { name: /^Оплатить через/ })).toHaveTextContent(
    "Выберите способ оплаты",
  );
  const pay = screen.getByRole("button", { name: /Оплатить 34,50/ });
  expect(pay).toBeDisabled();
  const sheet = await openMethods();
  const methods = within(sheet.getByRole("group", { name: "Способ оплаты" }));
  for (const label of ["Apple Pay", "Google Pay", "Банковская карта", "Наличными официанту"])
    expect(methods.getByRole("radio", { name: new RegExp(label) })).not.toBeChecked();
  expect(sheet.getByText("Платежи зашифрованы и защищены")).toBeInTheDocument();
  fireEvent.click(methods.getByRole("radio", { name: /Google Pay/ }));
  expect(methods.getByRole("radio", { name: /Google Pay/ })).toBeChecked();
  // The sheet closes on its own after the choice; the row shows the method.
  await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
  expect(screen.getByRole("button", { name: /^Оплатить через/ })).toHaveTextContent("Google Pay");
  expect(screen.getByRole("button", { name: "Разделить оплату" })).toBeEnabled();
  expect(pay).toBeEnabled();
  // Online methods are not wired yet: nothing is sent.
  fireEvent.click(pay);
  expect(callTableStaff).not.toHaveBeenCalled();
});
it("adds the waiter tip on the bill to the totals and the pay amount", async () => {
  vi.mocked(getTableBill).mockResolvedValue(bill);
  show(true);
  const tip = await screen.findByRole("region", { name: "Чаевые официанту" });
  expect(within(tip).getByRole("button", { name: "Нет" })).toHaveAttribute("aria-pressed", "true");
  expect(tip).toHaveTextContent("Без чаевых");
  fireEvent.click(within(tip).getByRole("button", { name: "10%" }));
  expect(tip).toHaveTextContent("+ 3,10");
  expect(screen.getByText("Итого").nextElementSibling).toHaveTextContent("37,60");
  expect(screen.getByText("Чаевые").nextElementSibling).toHaveTextContent("5,10");
  expect(screen.getByRole("button", { name: /Оплатить 37,60/ })).toBeInTheDocument();
  fireEvent.click(within(tip).getByRole("button", { name: "Другая" }));
  fireEvent.change(within(tip).getByRole("textbox", { name: "Сумма чаевых" }), {
    target: { value: "1,5" },
  });
  expect(screen.getByRole("button", { name: /Оплатить 36,00/ })).toBeInTheDocument();
  fireEvent.click(within(tip).getByRole("button", { name: "Нет" }));
  expect(screen.getByRole("button", { name: /Оплатить 34,50/ })).toBeInTheDocument();
});
it("sends the bill tip with the staff call and shows the server's total once, without adding it again", async () => {
  // The server's bill after the call carries the guest's 10% (3,10) next to the order tips.
  const called = {
    ...bill,
    payment_requested_at: "2026-11-08T12:30:00Z",
    guest_tip_minor: 310,
    tip_minor: bill.tip_minor + 310,
    total_minor: bill.total_minor + 310,
  };
  vi.mocked(getTableBill).mockResolvedValue(bill);
  vi.mocked(callTableStaff).mockResolvedValue(called);
  show(true);
  const tip = await screen.findByRole("region", { name: "Чаевые официанту" });
  fireEvent.click(within(tip).getByRole("button", { name: "10%" }));
  await payCash();
  expect(callTableStaff).toHaveBeenCalledWith("test-token", { mode: "percent", percent: 10 });
  expect(await screen.findByRole("status")).toHaveTextContent("К оплате 37,60");
  expect(screen.getByText("Итого").nextElementSibling).toHaveTextContent("37,60");
  expect(screen.getByText("Чаевые").nextElementSibling).toHaveTextContent("5,10");
});
it("keeps a call made from another phone and confirms the payment with a zero bill", async () => {
  vi.mocked(getTableBill)
    .mockResolvedValueOnce({ ...bill, payment_requested_at: "2026-11-08T12:30:00Z" })
    .mockResolvedValueOnce(null);
  vi.mocked(getTableReceipt)
    .mockResolvedValueOnce({
      items: [{ name: "Паста", quantity: 2, unit_price_minor: 1200, total_minor: 2400 }],
      total_minor: 2640,
      currency: "EUR",
    } as TableReceipt)
    .mockRejectedValue(new Error("offline"));
  show(true);
  expect(await screen.findByText("Сотрудник уже идёт")).toBeInTheDocument();
  await act(async () => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await screen.findByRole("heading", { name: "Оплата подтверждена" });
  expect(screen.getByText("Текущий счёт")).toHaveTextContent(/0,00/);
  expect(screen.queryByText("Паста")).not.toBeInTheDocument();
  fireEvent.click(
    await screen.findByRole("button", { name: /Чек визита.*1 позиция · оплачено 26,40/ }),
  );
  expect(await screen.findByText(/Не удалось загрузить чек/)).toBeInTheDocument();
  expect(getTableReceipt).toHaveBeenCalledWith("visit", expect.anything());
});
it("merges the same dish at the same price from several orders", async () => {
  const dish = {
    menu_item_id: "shakshuka",
    name: "Шакшука",
    quantity: 1,
    unit_price_minor: 1090,
    total_minor: 1090,
  };
  vi.mocked(getTableBill).mockResolvedValue({
    ...bill,
    items: [
      { ...dish, order_id: "one", order_number: 1 },
      { ...dish, order_id: "two", order_number: 2 },
      { ...dish, order_id: "three", order_number: 3, unit_price_minor: 1200, total_minor: 1200 },
    ],
  });
  show(true);
  const rows = (await screen.findAllByText("Шакшука")).map((name) => name.closest("li"));
  expect(rows).toHaveLength(2);
  expect(rows[0]).toHaveTextContent(/2 × 10,90.*21,80/);
  expect(rows[1]).toHaveTextContent(/1 × 12,00.*12,00/);
  expect(screen.getByText("3 блюда")).toBeInTheDocument();
});
it("says when the staff could not be called and lets the guest try again", async () => {
  vi.mocked(getTableBill).mockResolvedValue(bill);
  vi.mocked(callTableStaff).mockRejectedValueOnce(new Error("offline"));
  show(true);
  await payCash();
  expect(await screen.findByRole("alert")).toHaveTextContent("Не удалось вызвать сотрудника");
  expect(screen.getByRole("button", { name: /^Оплатить \d/ })).toBeEnabled();
});
it("shows a bill being settled without the payment button", async () => {
  vi.mocked(getTableBill).mockResolvedValue({ ...bill, status: "payment_pending" });
  show(true);
  expect(await screen.findByText("Счёт передан на оплату")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /^Оплатить через/ })).not.toBeInTheDocument();
});
it("shows a bill error instead of an empty bill and recovers on returning to the browser", async () => {
  vi.mocked(getTableBill).mockRejectedValueOnce(new Error("offline")).mockResolvedValueOnce(bill);
  show(true);
  expect(await screen.findByRole("alert")).toHaveTextContent("Не удалось загрузить счёт");
  expect(screen.queryByText("Пока нет заказов")).not.toBeInTheDocument();
  await act(async () => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await screen.findByText("Паста");
});
it("removes the previous bill when its QR is revoked during refresh", async () => {
  vi.mocked(getTableBill)
    .mockResolvedValueOnce(bill)
    .mockRejectedValueOnce(new APIError("qr_invalid", "revoked", 404));
  show(true);
  await screen.findByText("Паста");
  await act(async () => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
  expect(await screen.findByRole("alert")).toHaveTextContent("QR-код недействителен");
  expect(screen.queryByText("Паста")).not.toBeInTheDocument();
});
it("rejects invalid QR before loading venue or bill and permits retry", async () => {
  vi.mocked(resolveTableQR).mockRejectedValueOnce(new APIError("qr_invalid", "revoked", 404));
  show();
  expect(await screen.findByRole("alert")).toHaveTextContent("QR-код недействителен");
  expect(getPublicVenue).not.toHaveBeenCalled();
  expect(getTableBill).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Повторить" }));
  await screen.findByRole("heading", { name: "Pocket Bistro" });
});
it("refreshes the bill when returning to the browser", async () => {
  show(true);
  await screen.findByText("Пока нет заказов");
  vi.mocked(getTableBill).mockResolvedValue(bill);
  await act(async () => {
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await waitFor(() => expect(screen.getByText("Паста")).toBeInTheDocument());
});
it("provides entry and bill labels in every supported language", () => {
  for (const locale of ["en", "ua", "sk"] as const)
    for (const label of [
      "Назад к столу",
      "Оплатить счёт",
      "Заказать за стол",
      "Общий счёт",
      "Пока нет заказов",
      "Обновить счёт",
      "Сотрудник подойдёт к столу и примет оплату наличными.",
      "Счёт закрыт",
      "Счёт передан на оплату",
      "Оплата подтверждена",
      "Банковская карта",
      "Оплата наличными",
      "Разделить оплату",
      "Оплатить {amount}",
      "Счёт закроется, когда сотрудник подтвердит оплату.",
      "Не удалось вызвать сотрудника. Проверьте подключение и попробуйте ещё раз.",
    ])
      expect(translate(label, locale)).not.toBe(label);
});
it("opens the venue's information from the table home: open status, route, hours and contacts", async () => {
  show();
  fireEvent.click(await screen.findByRole("button", { name: "Информация" }));
  const panel = within(screen.getByRole("dialog", { name: "Информация" }));
  expect(panel.getByRole("link", { name: /Маршрут/ })).toHaveAttribute(
    "href",
    expect.stringContaining("google.com/maps/dir/"),
  );
  expect(panel.getByRole("button", { name: "Закрыть" })).toHaveFocus();
  fireEvent.keyDown(document, { key: "Escape" });
  expect(screen.queryByRole("dialog", { name: "Информация" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Информация" })).toHaveFocus();
});
