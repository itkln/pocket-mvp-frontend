import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { APIError } from "../../lib/api-client";
import {
  cancelBooking,
  getBookingDay,
  markBookingNoShow,
  type BookingDay,
  type DayBooking,
} from "../../lib/bookings-api";
import { seatReservation } from "../../lib/floor-api";
import { BookingsScreen } from "./bookings";
import { ConfirmProvider } from "./confirm-dialog";
import { I18nProvider } from "./i18n";

vi.mock("../../lib/bookings-api", () => ({
  getBookingDay: vi.fn(),
  cancelBooking: vi.fn(),
  markBookingNoShow: vi.fn(),
}));
vi.mock("../../lib/floor-api", () => ({ seatReservation: vi.fn() }));

const anna: DayBooking = {
  id: "anna",
  code: "A1B2C3",
  status: "confirmed",
  table_identifier: "04",
  guest_name: "Анна",
  guest_phone: "+421900000000",
  guest_count: 3,
  starts_at: "2026-11-15T17:00:00Z",
  ends_at: "2026-11-15T19:00:00Z",
  notes: "У окна",
  preorder: {
    order_number: 12,
    status: "new",
    total_minor: 1800,
    items: [{ name: "Суп", quantity: 2, unit_price_minor: 900 }],
  },
};
// Anna is expected at 18:00 Bratislava time, Boris was due at 12:00 and has not come.
const boris: DayBooking = {
  ...anna,
  id: "boris",
  guest_name: "Борис",
  guest_count: 2,
  starts_at: "2026-11-15T11:00:00Z",
  ends_at: "2026-11-15T13:00:00Z",
  notes: undefined,
  preorder: undefined,
};
const today: BookingDay = {
  date: "2026-11-15",
  now: "2026-11-15T12:00:00Z",
  timezone: "Europe/Bratislava",
  currency: "EUR",
  bookings: [boris, anna],
};
const notify = vi.fn();

const show = async () => {
  render(
    <I18nProvider initialLocale="ru">
      <ConfirmProvider>
        <BookingsScreen venueID="venue" venueName="Bistro" notify={notify} />
      </ConfirmProvider>
    </I18nProvider>,
  );
  await screen.findByText("Анна");
};
const card = (name: string) => screen.getByText(name).closest("li") as HTMLElement;

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getBookingDay).mockResolvedValue(today);
});

it("lists the day's bookings with times in the venue's zone, preorders and a summary", async () => {
  await show();
  expect(getBookingDay).toHaveBeenCalledWith("venue");
  expect(screen.getByText("Сегодня")).toBeInTheDocument();
  expect(screen.getByText("Ожидаем: 2")).toBeInTheDocument();
  expect(screen.getByText("Гостей: 5")).toBeInTheDocument();
  expect(screen.getByText("С предзаказом: 1")).toBeInTheDocument();
  const annaCard = within(card("Анна"));
  expect(annaCard.getByText("18:00")).toBeInTheDocument();
  expect(annaCard.getByText("Стол 04")).toBeInTheDocument();
  expect(annaCard.getByText("Предзаказ №12")).toBeInTheDocument();
  expect(annaCard.getByText("Суп")).toBeInTheDocument();
  expect(annaCard.getByText("У окна")).toBeInTheDocument();
  // Anna's time has not come: she can be seated or cancelled, not marked absent.
  expect(annaCard.queryByRole("button", { name: "Не пришли" })).not.toBeInTheDocument();
  expect(within(card("Борис")).getByText("Опаздывают")).toBeInTheDocument();
});

it("moves between days and back to today", async () => {
  await show();
  vi.mocked(getBookingDay).mockResolvedValueOnce({ ...today, date: "2026-11-16", bookings: [] });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Следующий день" })));
  expect(getBookingDay).toHaveBeenLastCalledWith("venue", "2026-11-16");
  expect(await screen.findByText("Броней нет")).toBeInTheDocument();
  expect(screen.getByText("Завтра")).toBeInTheDocument();
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Сегодня" })));
  expect(getBookingDay).toHaveBeenLastCalledWith("venue", "2026-11-15");
  expect(await screen.findByText("Анна")).toBeInTheDocument();
});

it("seats a party, marks a late one absent and cancels after confirmation", async () => {
  await show();
  vi.mocked(seatReservation).mockResolvedValue({} as never);
  await act(async () =>
    fireEvent.click(within(card("Анна")).getByRole("button", { name: "Посадить" })),
  );
  expect(seatReservation).toHaveBeenCalledWith("venue", "anna");
  expect(notify).toHaveBeenCalledWith("Гости Анна за столом 04");

  vi.mocked(markBookingNoShow).mockResolvedValue({
    ...today,
    bookings: [{ ...boris, status: "no_show" }, anna],
  });
  await act(async () =>
    fireEvent.click(within(card("Борис")).getByRole("button", { name: "Не пришли" })),
  );
  expect(markBookingNoShow).toHaveBeenCalledWith("venue", "boris");
  expect(within(card("Борис")).getByText("Визит не состоялся")).toBeInTheDocument();

  vi.mocked(cancelBooking).mockRejectedValue(new APIError("preorder_in_progress", "", 409));
  fireEvent.click(within(card("Анна")).getByRole("button", { name: "Отменить" }));
  const dialog = await screen.findByRole("alertdialog");
  expect(within(dialog).getByText(/и её предзаказ будут отменены/)).toBeInTheDocument();
  await act(async () =>
    fireEvent.click(within(dialog).getByRole("button", { name: "Отменить бронь" })),
  );
  expect(cancelBooking).toHaveBeenCalledWith("venue", "anna");
  expect(notify).toHaveBeenLastCalledWith(
    "Предзаказ уже готовится. Сначала завершите или отмените его в заказах",
  );
});
