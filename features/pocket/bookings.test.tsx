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
  week: [
    { date: "2026-11-12", count: 0 },
    { date: "2026-11-13", count: 1 },
    { date: "2026-11-14", count: 5 },
    { date: "2026-11-15", count: 2 },
    { date: "2026-11-16", count: 0 },
    { date: "2026-11-17", count: 3 },
    { date: "2026-11-18", count: 0 },
  ],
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

it("lists the day's bookings by status with times in the venue's zone, preorders and figures", async () => {
  await show();
  expect(getBookingDay).toHaveBeenCalledWith("venue");
  expect(screen.getByText("Bistro · сегодня, 15 ноября")).toBeInTheDocument();
  // The strip: seven days around today with their counts.
  const strip = within(screen.getByRole("group", { name: "День" }));
  const todayButton = strip.getByRole("button", { name: "Сегодня, 15 ноября" });
  expect(todayButton).toHaveAttribute("aria-pressed", "true");
  expect(within(todayButton).getByText("2 брони")).toBeInTheDocument();
  expect(strip.getByText("5 броней")).toBeInTheDocument();
  expect(strip.getByText("1 бронь")).toBeInTheDocument();

  const stat = (label: string) =>
    screen
      .getAllByText(label)
      .find((node) => node.closest(".bookings-stat"))!
      .closest("div")!;
  expect(within(stat("Ожидаем")).getByText("2")).toBeInTheDocument();
  expect(within(stat("Ожидаем")).getByText("Опаздывают: 1")).toBeInTheDocument();
  expect(within(stat("Гостей")).getByText("5")).toBeInTheDocument();
  expect(within(stat("С предзаказом")).getByText("№12")).toBeInTheDocument();
  expect(within(stat("В заведении")).getByText("Гостей за столами: 0")).toBeInTheDocument();

  // Both are expected; Boris is late, so he comes first.
  const expected = screen.getByRole("heading", { name: "Ожидаем" }).closest("section")!;
  expect(within(expected).getByText("Сейчас 13:00")).toBeInTheDocument();
  const names = within(expected)
    .getAllByRole("listitem")
    .filter((item) => item.classList.contains("booking-card"))
    .map((item) => item.querySelector("strong")?.textContent);
  expect(names).toEqual(["Борис", "Анна"]);

  const annaCard = within(card("Анна"));
  expect(annaCard.getByText("18:00")).toBeInTheDocument();
  expect(annaCard.getByText("до 20:00")).toBeInTheDocument();
  expect(annaCard.getByText("Стол 04")).toBeInTheDocument();
  expect(annaCard.getByText("Предзаказ №12")).toBeInTheDocument();
  expect(annaCard.getByText(/1 позиция/)).toBeInTheDocument();
  expect(annaCard.getByText("Суп")).toBeInTheDocument();
  expect(annaCard.getByText("У окна")).toBeInTheDocument();
  // Anna's time has not come: she can be seated or cancelled, not marked absent.
  expect(annaCard.queryByRole("button", { name: "Не пришли" })).not.toBeInTheDocument();
  expect(within(card("Борис")).getByText("Опаздывают · 1 ч 0 мин")).toBeInTheDocument();
});

it("moves between days on the strip, jumps to a date and back to today", async () => {
  await show();
  vi.mocked(getBookingDay).mockResolvedValueOnce({
    ...today,
    date: "2026-11-16",
    bookings: [],
    week: undefined,
  });
  await act(async () => fireEvent.click(screen.getByRole("button", { name: "Следующий день" })));
  expect(getBookingDay).toHaveBeenLastCalledWith("venue", "2026-11-16");
  expect(await screen.findByText("Броней нет")).toBeInTheDocument();
  expect(screen.getByText("Bistro · завтра, 16 ноября")).toBeInTheDocument();
  // Still on the strip: it stays put and keeps the counts it knows.
  const strip = within(screen.getByRole("group", { name: "День" }));
  expect(strip.getByRole("button", { name: "Сегодня, 15 ноября" })).toHaveAttribute(
    "aria-pressed",
    "false",
  );
  expect(strip.getByText("5 броней")).toBeInTheDocument();

  vi.mocked(getBookingDay).mockResolvedValueOnce({
    ...today,
    date: "2026-11-25",
    bookings: [],
    week: [],
  });
  await act(async () =>
    fireEvent.change(screen.getByLabelText("Выбрать дату"), { target: { value: "2026-11-25" } }),
  );
  expect(getBookingDay).toHaveBeenLastCalledWith("venue", "2026-11-25");
  // Off the strip: it centres on the new date and offers the way back.
  expect(
    await screen.findByRole("button", { name: /25 ноября/, pressed: true }),
  ).toBeInTheDocument();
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
  expect(
    screen.getByRole("heading", { name: "Завершённые и отменённые" }).closest("section"),
  ).toContainElement(card("Борис"));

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
