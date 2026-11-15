import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BookingPicker } from "./booking-picker";
import { I18nProvider } from "../i18n";
import { APIError } from "../../../lib/api-client";
import {
  createPublicReservation,
  getPublicVenueMenu,
  getVenueAvailability,
  type PublicMenuCategory,
} from "../../../lib/public-catalog-api";

vi.mock("../../../lib/public-catalog-api", async (original) => ({
  ...(await original<object>()),
  getVenueAvailability: vi.fn(),
  getPublicVenueMenu: vi.fn(),
  createPublicReservation: vi.fn(),
}));

const menu: PublicMenuCategory[] = [
  {
    id: "food",
    name: "Еда",
    items: [
      {
        id: "pasta",
        name: "Паста",
        description: "Паста с грибами и пармезаном",
        price_minor: 1200,
        currency: "EUR",
        image_url: "/pasta.jpg",
      },
    ],
  },
];

const bookingDate = (() => {
  const value = new Date();
  value.setUTCDate(value.getUTCDate() + 2);
  return value.toISOString().slice(0, 10);
})();

afterEach(() => vi.unstubAllGlobals());

beforeEach(() => {
  localStorage.clear();
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
  };
  vi.mocked(createPublicReservation).mockReset();
  vi.mocked(getPublicVenueMenu).mockReset();
  vi.mocked(getVenueAvailability).mockImplementation(async (venueID, date, guests) => ({
    venue_id: venueID,
    date: date || bookingDate,
    timezone: "Europe/Bratislava",
    guests,
    duration_minutes: 120,
    slots: [
      {
        time: "18:00",
        starts_at: `${bookingDate}T16:00:00Z`,
        ends_at: `${bookingDate}T18:00:00Z`,
        tables: [
          { id: "small", identifier: "01", seats: 2 },
          { id: "large", identifier: "02", seats: 4 },
        ],
      },
    ],
  }));
});

describe("BookingPicker", () => {
  it("asks for contacts before wishes and explains what is missing", async () => {
    render(
      <I18nProvider initialLocale="ru">
        <BookingPicker venueID="venue-a" menu={menu} preorderEnabled />
      </I18nProvider>,
    );
    expect(await screen.findByText("Выберите время, чтобы продолжить")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Пожелания к брони" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "18:00" }));
    const contacts = screen.getByRole("heading", { name: "Контакты" });
    const wishes = screen.getByRole("heading", { name: "Пожелания к брони" });
    expect(
      contacts.compareDocumentPosition(wishes) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getByText("Введите имя и телефон")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("Имя"), { target: { value: "Анна Гость" } });
    fireEvent.change(screen.getByLabelText("Телефон"), { target: { value: "+421900123456" } });
    expect(screen.queryByText("Введите имя и телефон")).not.toBeInTheDocument();
  });

  it("keeps the visit and step in one header while choosing dishes, then reviews them", async () => {
    render(
      <I18nProvider initialLocale="ru">
        <BookingPicker venueID="venue-a" venueName="Demo Bistro" menu={menu} preorderEnabled />
      </I18nProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "18:00" }));
    fireEvent.change(screen.getByLabelText("Имя"), { target: { value: "Анна Гость" } });
    fireEvent.change(screen.getByLabelText("Телефон"), { target: { value: "+421900123456" } });
    fireEvent.click(screen.getByRole("button", { name: "Продолжить к предзаказу" }));
    expect(screen.getByRole("heading", { name: "Предзаказ блюд" }).parentElement).toHaveTextContent(
      "2 гостя",
    );
    expect(screen.getByText("2 из 3")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Закрыть" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Добавить Паста" }));
    fireEvent.click(screen.getByRole("button", { name: "Добавить Паста" }));
    fireEvent.click(screen.getByRole("button", { name: /^Продолжить\s*\d/ }));
    expect(screen.getByText("2 блюда")).toBeInTheDocument();
    expect(screen.getByText("× 2")).toBeInTheDocument();
    expect(screen.getByText("Анна Гость")).toBeInTheDocument();
    expect(screen.getByText("+421900123456")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Оплата" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Изменить контакты" }));
    expect(screen.getByLabelText("Имя")).toHaveValue("Анна Гость");
  });

  it("confirms a preorder without offering tips", async () => {
    vi.mocked(createPublicReservation).mockResolvedValue({
      id: "reservation-food",
      code: "FOOD123",
      starts_at: `${bookingDate}T16:00:00Z`,
      guest_count: 2,
      preorder_total_minor: 1200,
      preorder_subtotal_minor: 1200,
      preorder_tip_minor: 0,
      currency: "EUR",
    });
    render(
      <I18nProvider initialLocale="ru">
        <BookingPicker venueID="venue-a" menu={menu} preorderEnabled />
      </I18nProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "18:00" }));
    fireEvent.change(screen.getByLabelText("Имя"), { target: { value: "Анна Гость" } });
    fireEvent.change(screen.getByLabelText("Телефон"), { target: { value: "+421900123456" } });
    fireEvent.click(screen.getByRole("button", { name: "Продолжить к предзаказу" }));
    fireEvent.click(screen.getByRole("button", { name: "Добавить Паста" }));
    fireEvent.click(screen.getByRole("button", { name: /^Продолжить\s*\d/ }));
    expect(screen.queryByRole("group", { name: "Чаевые" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Другая сумма" })).not.toBeInTheDocument();
    expect(screen.getByText("Итого к оплате").parentElement).toHaveTextContent("12,00");
    fireEvent.click(screen.getByRole("button", { name: "Подтвердить бронь" }));
    await screen.findByText("Номер брони: FOOD123");
    expect(createPublicReservation).toHaveBeenCalledWith(
      "venue-a",
      expect.objectContaining({ expected_total_minor: 1200 }),
    );
    expect(vi.mocked(createPublicReservation).mock.calls[0][1]).not.toHaveProperty("tip");
    expect(screen.getByRole("status")).not.toHaveTextContent("Чаевые");
  });
  it("shows only preorder categories, including navigation and dish details", async () => {
    const categories = [
      ...menu,
      {
        id: "drinks",
        name: "Напитки",
        preorder_enabled: false,
        items: [{ id: "tea", name: "Чай", price_minor: 300, currency: "EUR" }],
      },
    ];
    render(
      <I18nProvider initialLocale="ru">
        <BookingPicker venueID="venue-a" menu={categories} preorderEnabled />
      </I18nProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "18:00" }));
    fireEvent.change(screen.getByLabelText("Имя"), { target: { value: "Анна Гость" } });
    fireEvent.change(screen.getByLabelText("Телефон"), { target: { value: "+421900123456" } });
    fireEvent.click(screen.getByRole("button", { name: "Продолжить к предзаказу" }));
    expect(screen.getByRole("button", { name: "Еда" })).toHaveAttribute("aria-current", "location");
    expect(screen.queryByRole("button", { name: "Напитки" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Добавить Чай" })).not.toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Подробнее о блюде: Чай" }),
    ).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Добавить Паста" }));
    expect(screen.getByRole("button", { name: /^Продолжить\s*\d/ })).toHaveTextContent("12,00");
  });

  it("requires removal when the venue disables a selected category and still permits an ordinary booking", async () => {
    vi.mocked(createPublicReservation)
      .mockRejectedValueOnce(new APIError("item_unavailable", "Item unavailable", 409))
      .mockResolvedValueOnce({
        id: "reservation-plain",
        code: "PLAIN",
        starts_at: `${bookingDate}T16:00:00Z`,
        guest_count: 2,
        preorder_total_minor: 0,
        currency: "EUR",
      });
    vi.mocked(getPublicVenueMenu).mockResolvedValue([{ ...menu[0], preorder_enabled: false }]);
    render(
      <I18nProvider initialLocale="ru">
        <BookingPicker venueID="venue-a" menu={menu} preorderEnabled />
      </I18nProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "18:00" }));
    fireEvent.change(screen.getByLabelText("Имя"), { target: { value: "Анна Гость" } });
    fireEvent.change(screen.getByLabelText("Телефон"), { target: { value: "+421900123456" } });
    fireEvent.click(screen.getByRole("button", { name: "Продолжить к предзаказу" }));
    fireEvent.click(screen.getByRole("button", { name: "Добавить Паста" }));
    fireEvent.click(screen.getByRole("button", { name: /^Продолжить\s*\d/ }));
    fireEvent.click(screen.getByRole("button", { name: "Подтвердить бронь" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("больше недоступно");
    expect(screen.queryByRole("button", { name: "Еда" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Продолжить\s*\d/ })).toBeDisabled();
    expect(createPublicReservation).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Убрать" }));
    fireEvent.click(screen.getByRole("button", { name: "Забронировать без предзаказа" }));
    await waitFor(() =>
      expect(createPublicReservation).toHaveBeenLastCalledWith(
        "venue-a",
        expect.objectContaining({ items: [] }),
      ),
    );
    expect(await screen.findByText("Номер брони: PLAIN")).toBeInTheDocument();
  });

  it("opens dish details in mobile preorder and adds the chosen quantity without booking", async () => {
    render(
      <I18nProvider initialLocale="ru">
        <BookingPicker venueID="venue-a" menu={menu} preorderEnabled />
      </I18nProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "18:00" }));
    fireEvent.change(screen.getByLabelText("Имя"), { target: { value: "Анна Гость" } });
    fireEvent.change(screen.getByLabelText("Телефон"), { target: { value: "+421900123456" } });
    fireEvent.click(screen.getByRole("button", { name: "Продолжить к предзаказу" }));
    const detailsButton = screen.getByRole("button", { name: "Подробнее о блюде: Паста" });
    fireEvent.click(detailsButton);
    const dialog = screen.getByRole("dialog", { name: "Паста" });
    expect(within(dialog).getByRole("img", { name: "Паста" })).toBeInTheDocument();
    expect(within(dialog).getByText("Паста с грибами и пармезаном")).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "Увеличить количество" }));
    fireEvent.click(within(dialog).getByRole("button", { name: /^Добавить/ }));
    expect(screen.queryByRole("dialog", { name: "Паста" })).not.toBeInTheDocument();
    expect(screen.getByLabelText("Паста: 2")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Продолжить\s*\d/ })).toHaveTextContent("24,00");
    expect(createPublicReservation).not.toHaveBeenCalled();
  });

  it("shows a written month for Slovak booking dates", async () => {
    vi.mocked(getVenueAvailability).mockResolvedValue({
      venue_id: "venue-a",
      date: "2026-10-09",
      timezone: "Europe/Bratislava",
      guests: 2,
      duration_minutes: 120,
      slots: [],
    });
    render(
      <I18nProvider initialLocale="sk">
        <BookingPicker venueID="venue-a" />
      </I18nProvider>,
    );
    expect(await screen.findByText(/9\. októbra/)).toBeInTheDocument();
  });

  it("separates day and evening slots at 18:00", async () => {
    vi.mocked(getVenueAvailability).mockImplementation(async (venueID, date, guests) => ({
      venue_id: venueID,
      date: date || bookingDate,
      timezone: "Europe/Bratislava",
      guests,
      duration_minutes: 120,
      slots: ["12:00", "17:30", "18:00", "20:00"].map((time) => ({
        time,
        starts_at: `${bookingDate}T12:00:00Z`,
        ends_at: `${bookingDate}T14:00:00Z`,
        tables: [],
      })),
    }));
    render(
      <I18nProvider initialLocale="ru">
        <BookingPicker venueID="venue-a" />
      </I18nProvider>,
    );
    const day = await screen.findByRole("button", { name: "День" });
    const evening = screen.getByRole("button", { name: "Вечер" });
    expect(day).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "12:00" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "17:30" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "18:00" })).not.toBeInTheDocument();
    fireEvent.click(evening);
    expect(evening).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("button", { name: "17:30" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "18:00" }));
    expect(screen.getByRole("button", { name: "18:00" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(day);
    expect(screen.getByRole("button", { name: "12:00" })).toBeInTheDocument();
    fireEvent.click(evening);
    expect(screen.getByRole("button", { name: "18:00" })).toHaveAttribute("aria-pressed", "false");
  });

  it("opens an anchored date picker and closes it on an outside click", async () => {
    render(
      <I18nProvider initialLocale="ru">
        <BookingPicker venueID="venue-a" />
      </I18nProvider>,
    );
    const trigger = await screen.findByRole("button", { name: "Выбрать дату" });
    await waitFor(() => expect(trigger).toBeEnabled());
    fireEvent.click(trigger);
    expect(screen.getByRole("dialog", { name: "Выбор даты" })).toBeInTheDocument();
    expect(document.querySelector(".venue-dialog-backdrop")).not.toBeInTheDocument();
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("dialog", { name: "Выбор даты" })).not.toBeInTheDocument();
  });

  it("offers booking wishes and keeps the comment while date, guests and time change", async () => {
    render(
      <I18nProvider initialLocale="ru">
        <BookingPicker venueID="venue-a" />
      </I18nProvider>,
    );
    expect(screen.getByRole("heading", { name: "Забронировать стол" })).toBeInTheDocument();
    expect(
      screen.queryByRole("textbox", { name: "Комментарий к ресторану" }),
    ).not.toBeInTheDocument();

    fireEvent.click(await screen.findByRole("button", { name: "18:00" }));
    const dateWish = screen.getByRole("button", { name: "Свидание" });
    fireEvent.click(dateWish);
    expect(dateWish).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(screen.getByRole("button", { name: "С детьми" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Комментарий к ресторану" }), {
      target: { value: "Нужен детский стул" },
    });
    expect(screen.getByRole("textbox", { name: "Комментарий к ресторану" })).toHaveValue(
      "Нужен детский стул",
    );
    expect(screen.queryByRole("button", { name: /Стол 01/ })).not.toBeInTheDocument();
    expect(screen.queryByText("Не важен")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Увеличить количество гостей" }));
    await waitFor(() =>
      expect(getVenueAvailability).toHaveBeenLastCalledWith(
        "venue-a",
        bookingDate,
        3,
        expect.any(AbortSignal),
      ),
    );
    fireEvent.click(await screen.findByRole("button", { name: "18:00" }));
    expect(screen.getByRole("button", { name: "Свидание" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "С детьми" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("textbox", { name: "Комментарий к ресторану" })).toHaveValue(
      "Нужен детский стул",
    );
    fireEvent.click(screen.getByRole("button", { name: "Свидание" }));
    expect(screen.getByRole("button", { name: "Свидание" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("saves contact, time and selected dishes as one reservation", async () => {
    vi.mocked(createPublicReservation).mockResolvedValue({
      id: "reservation-1",
      code: "ABC123",
      starts_at: `${bookingDate}T16:00:00Z`,
      guest_count: 2,
      preorder_total_minor: 2400,
      currency: "EUR",
    });
    render(
      <I18nProvider initialLocale="ru">
        <BookingPicker venueID="venue-a" menu={menu} preorderEnabled />
      </I18nProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "18:00" }));
    fireEvent.change(screen.getByLabelText("Имя"), { target: { value: "Анна Гость" } });
    fireEvent.change(screen.getByLabelText("Телефон"), { target: { value: "+421900123456" } });
    fireEvent.change(screen.getByRole("textbox", { name: "Комментарий к ресторану" }), {
      target: { value: "У окна" },
    });
    expect(screen.queryByRole("button", { name: "Добавить Паста" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Продолжить к предзаказу" }));
    expect(screen.getByRole("img", { name: "Паста" }).parentElement).toHaveStyle({
      backgroundImage: 'url("/pasta.jpg")',
    });
    expect(screen.queryByLabelText("Имя")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Добавить Паста" }));
    fireEvent.click(screen.getByRole("button", { name: "Добавить Паста" }));
    fireEvent.click(screen.getByRole("button", { name: "Назад" }));
    expect(screen.getByLabelText("Имя")).toHaveValue("Анна Гость");
    expect(screen.getByRole("textbox", { name: "Комментарий к ресторану" })).toHaveValue("У окна");
    fireEvent.click(screen.getByRole("button", { name: "Продолжить к предзаказу" }));
    fireEvent.click(screen.getByRole("button", { name: /^Продолжить\s*\d/ }));
    expect(createPublicReservation).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "Подтверждение брони" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Подтвердить бронь" }));
    await waitFor(() =>
      expect(createPublicReservation).toHaveBeenCalledWith(
        "venue-a",
        expect.objectContaining({
          starts_at: `${bookingDate}T16:00:00Z`,
          guests: 2,
          guest_name: "Анна Гость",
          guest_phone: "+421900123456",
          notes: "У окна",
          items: [{ menu_item_id: "pasta", quantity: 2, expected_price_minor: 1200 }],
          idempotency_key: expect.any(String),
        }),
      ),
    );
    expect(await screen.findByText("Бронь подтверждена")).toBeInTheDocument();
    expect(screen.getByText("Номер брони: ABC123")).toBeInTheDocument();
  });

  it("opens and books without preorder on HTTP without crypto.randomUUID", async () => {
    vi.stubGlobal("crypto", { getRandomValues: crypto.getRandomValues.bind(crypto) });
    vi.mocked(createPublicReservation).mockResolvedValue({
      id: "reservation-empty",
      code: "EMPTY",
      starts_at: `${bookingDate}T16:00:00Z`,
      guest_count: 2,
      preorder_total_minor: 0,
      currency: "EUR",
    });
    render(
      <I18nProvider initialLocale="ru">
        <BookingPicker venueID="venue-a" menu={menu} preorderEnabled />
      </I18nProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "18:00" }));
    expect(screen.getByRole("button", { name: "Продолжить к предзаказу" })).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Имя"), { target: { value: "Анна Гость" } });
    fireEvent.change(screen.getByLabelText("Телефон"), { target: { value: "+421900123456" } });
    fireEvent.click(screen.getByRole("button", { name: "Продолжить к предзаказу" }));
    expect(createPublicReservation).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Забронировать без предзаказа" }));
    await waitFor(() =>
      expect(createPublicReservation).toHaveBeenCalledWith(
        "venue-a",
        expect.objectContaining({
          items: [],
          idempotency_key: expect.stringMatching(
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
          ),
        }),
      ),
    );
    expect(await screen.findByText("Номер брони: EMPTY")).toBeInTheDocument();
  });

  it("uses the venue menu grid and switches categories while keeping selected dishes", async () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn(() => ({ matches: false })),
    );
    const scrollTo = vi.fn();
    const categories = [
      ...menu,
      {
        id: "desserts",
        name: "Десерты",
        items: [
          {
            id: "cake",
            name: "Чизкейк",
            price_minor: 700,
            currency: "EUR",
            image_url: "/cake.jpg",
          },
        ],
      },
    ];
    render(
      <I18nProvider initialLocale="ru">
        <BookingPicker venueID="venue-a" menu={categories} preorderEnabled />
      </I18nProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "18:00" }));
    fireEvent.change(screen.getByLabelText("Имя"), { target: { value: "Анна Гость" } });
    fireEvent.change(screen.getByLabelText("Телефон"), { target: { value: "+421900123456" } });
    fireEvent.click(screen.getByRole("button", { name: "Продолжить к предзаказу" }));
    const container = document.querySelector(".venue-booking-scroll")!;
    Object.defineProperty(container, "scrollTo", { value: scrollTo });
    const desserts = screen.getByRole("button", { name: "Десерты" });
    expect(screen.getByRole("navigation", { name: "Категории меню" })).toBeInTheDocument();
    expect(document.querySelectorAll(".mobile-preorder-menu .venue-public-menu-grid")).toHaveLength(
      2,
    );
    expect(screen.queryByRole("button", { name: "Убрать Паста" })).not.toBeInTheDocument();
    const layoutToggle = screen.getByRole("button", { name: "Показать списком" });
    expect(layoutToggle.previousElementSibling).toBe(
      screen.getByRole("button", { name: "Забронировать без предзаказа" }),
    );
    fireEvent.click(layoutToggle);
    expect(document.querySelectorAll(".mobile-preorder-menu .venue-public-menu-list")).toHaveLength(
      2,
    );
    fireEvent.click(screen.getByRole("button", { name: "Добавить Паста" }));
    fireEvent.click(screen.getByRole("button", { name: "Показать сеткой" }));
    expect(document.querySelectorAll(".mobile-preorder-menu .venue-public-menu-list")).toHaveLength(
      0,
    );
    expect(screen.getByLabelText("Паста: 1")).toBeInTheDocument();
    expect(createPublicReservation).not.toHaveBeenCalled();
    fireEvent.click(desserts);
    expect(desserts).toHaveAttribute("aria-current", "location");
    expect(scrollTo).toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Добавить Чизкейк" }));
    expect(screen.getByLabelText("Паста: 1")).toBeInTheDocument();
    expect(screen.getByLabelText("Чизкейк: 1")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Продолжить\s*\d/ })).toHaveTextContent("19,00");
    fireEvent.click(screen.getByRole("button", { name: "Убрать Паста" }));
    expect(screen.queryByLabelText("Паста: 1")).not.toBeInTheDocument();
  });

  it("requires a second confirmation after the server reports a new price", async () => {
    vi.mocked(createPublicReservation)
      .mockRejectedValueOnce(new APIError("price_changed", "Price changed", 409))
      .mockResolvedValueOnce({
        id: "reservation-2",
        code: "DEF456",
        starts_at: `${bookingDate}T16:00:00Z`,
        guest_count: 2,
        preorder_total_minor: 1400,
        currency: "EUR",
      });
    vi.mocked(getPublicVenueMenu).mockResolvedValue([
      { ...menu[0], items: [{ ...menu[0].items[0], price_minor: 1400 }] },
    ]);
    render(
      <I18nProvider initialLocale="ru">
        <BookingPicker venueID="venue-a" menu={menu} preorderEnabled />
      </I18nProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "18:00" }));
    fireEvent.change(screen.getByLabelText("Имя"), { target: { value: "Анна Гость" } });
    fireEvent.change(screen.getByLabelText("Телефон"), { target: { value: "+421900123456" } });
    fireEvent.click(screen.getByRole("button", { name: "Продолжить к предзаказу" }));
    fireEvent.click(screen.getByRole("button", { name: "Добавить Паста" }));
    fireEvent.click(screen.getByRole("button", { name: /^Продолжить\s*\d/ }));
    expect(createPublicReservation).not.toHaveBeenCalled();
    expect(screen.getByRole("heading", { name: "Подтверждение брони" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Подтвердить бронь" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Цена изменилась");
    expect(createPublicReservation).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Подтвердить новую сумму" }));
    await waitFor(() =>
      expect(createPublicReservation).toHaveBeenLastCalledWith(
        "venue-a",
        expect.objectContaining({
          items: [{ menu_item_id: "pasta", quantity: 1, expected_price_minor: 1400 }],
        }),
      ),
    );
    expect(await screen.findByText("Номер брони: DEF456")).toBeInTheDocument();
  });
});
