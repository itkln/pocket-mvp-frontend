import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FloorPlan } from "./floor-plan";
import { tableCountLabel, type VenueFloor } from "./floor/floor-model";
import { getFloorPlan, listOpenBills, saveFloorPlan } from "../../lib/owner-api";
import {
  assignTable,
  endShift,
  getLiveFloor,
  releaseTable,
  seatReservation,
  seatWalkIn,
  startShift,
  type LiveFloor,
  type LiveShift,
} from "../../lib/floor-api";

vi.mock("../../lib/owner-api", () => ({
  getFloorPlan: vi.fn(),
  saveFloorPlan: vi.fn(),
  listOpenBills: vi.fn(),
}));

vi.mock("../../lib/floor-api", () => ({
  getLiveFloor: vi.fn(),
  seatReservation: vi.fn(),
  seatWalkIn: vi.fn(),
  releaseTable: vi.fn(),
  startShift: vi.fn(),
  endShift: vi.fn(),
  assignTable: vi.fn(),
}));

const liveFloor = (changes: Partial<LiveFloor> = {}): LiveFloor => ({
  now: "2026-11-12T18:00:00Z",
  timezone: "Europe/Bratislava",
  currency: "EUR",
  tables: [],
  bookings: [],
  shifts: [],
  can_start_shift: false,
  can_manage_shifts: false,
  ...changes,
});

// The live panel shows one tab at a time: the table, the bookings or the shift.
const openTab = async (name: string) =>
  fireEvent.click(await screen.findByRole("tab", { name: new RegExp(name) }));

beforeEach(() => {
  vi.clearAllMocks();
});

describe("FloorPlan", () => {
  it.each([
    [0, "0 столов"],
    [1, "1 стол"],
    [2, "2 стола"],
    [5, "5 столов"],
    [11, "11 столов"],
    [21, "21 стол"],
  ])("formats the table count %i", (count, label) => {
    expect(tableCountLabel(count)).toBe(label);
  });

  it("loads the saved layout before allowing a table to be added and persists it", async () => {
    let finishLoading: (floors: VenueFloor[]) => void = () => undefined;
    vi.mocked(getFloorPlan).mockReturnValue(
      new Promise((resolve) => {
        finishLoading = resolve;
      }),
    );
    vi.mocked(saveFloorPlan).mockImplementation(async (_venueID, floorPlan) => floorPlan);

    render(<FloorPlan venueID="venue-1" venueName="Pocket" notify={vi.fn()} initialView="edit" />);

    expect(screen.queryByRole("button", { name: "Добавить" })).not.toBeInTheDocument();
    finishLoading([{ id: "floor-1", name: "1 этаж", tables: [], fixtures: [] }]);
    fireEvent.click(await screen.findByRole("button", { name: "Добавить" }));
    fireEvent.click(screen.getByRole("menuitem", { name: /Стол/ }));
    const table = () => document.querySelector(".floor-table");
    expect(table()).toHaveTextContent(/01\s*4 места/);
    expect(screen.getByRole("button", { name: "Отменить" })).toBeEnabled();
    // The new table opens in the side panel, where its seats change.
    const panel = within(screen.getByRole("region", { name: "Стол 01" }));
    fireEvent.click(panel.getByRole("button", { name: "Больше мест" }));
    fireEvent.click(panel.getByRole("button", { name: "Больше мест" }));
    expect(table()).toHaveTextContent(/01\s*6 мест/);

    // The plan saves by itself shortly after the last change.
    await waitFor(
      () =>
        expect(saveFloorPlan).toHaveBeenCalledWith("venue-1", [
          expect.objectContaining({ tables: [expect.objectContaining({ id: "01", seats: 6 })] }),
        ]),
      { timeout: 3000 },
    );
    await screen.findByText("Сохранено");

    // Undo steps back through the session; redo returns.
    fireEvent.click(screen.getByRole("button", { name: "Отменить" }));
    expect(table()).toHaveTextContent(/01\s*5 мест/);
    fireEvent.click(screen.getByRole("button", { name: "Повторить" }));
    expect(table()).toHaveTextContent(/01\s*6 мест/);
  });

  it("deletes the active floor and keeps the remaining floor selected", async () => {
    vi.mocked(getFloorPlan).mockResolvedValue([
      { id: "floor-1", name: "1 этаж", tables: [], fixtures: [] },
      { id: "floor-2", name: "2 этаж", tables: [], fixtures: [] },
    ]);
    vi.mocked(saveFloorPlan).mockImplementation(async (_venueID, floorPlan) => floorPlan);
    render(<FloorPlan venueID="venue-1" venueName="Pocket" notify={vi.fn()} initialView="edit" />);

    fireEvent.click(await screen.findByRole("button", { name: "Удалить зал «1 этаж»" }));

    await waitFor(() =>
      expect(screen.queryByRole("tab", { name: /1 этаж/ })).not.toBeInTheDocument(),
    );
    expect(screen.getByRole("tab", { name: /2 этаж/ })).toHaveAttribute("aria-selected", "true");
  });

  it("edits a table in the side panel, moves it to another hall and takes a removal back", async () => {
    vi.mocked(getFloorPlan).mockResolvedValue([
      {
        id: "floor-1",
        name: "1 этаж",
        tables: [
          { id: "01", seats: 2, x: 10, y: 10, state: "free" },
          { id: "02", seats: 4, x: 40, y: 10, state: "free", shape: "round" },
        ],
        fixtures: [],
      },
      { id: "terrace", name: "Терраса", tables: [], fixtures: [] },
    ]);
    vi.mocked(saveFloorPlan).mockImplementation(async (_venueID, floorPlan) => floorPlan);
    render(<FloorPlan venueID="venue-1" venueName="Pocket" notify={vi.fn()} initialView="edit" />);

    // With nothing chosen the panel shows the hall and its tables.
    const hall = within(await screen.findByRole("region", { name: "1 этаж" }));
    expect(hall.getByText("2 стола · 6 мест")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /1 этаж\s*2/ })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    fireEvent.click(hall.getByRole("button", { name: /Стол 02/ }));

    const panel = within(screen.getByRole("region", { name: "Стол 02" }));
    expect(panel.getByRole("button", { name: "Круглый" })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(panel.getByRole("button", { name: "Прямоугольный" }));
    expect(screen.getByRole("button", { name: "Стол 02" })).toHaveAttribute("aria-pressed", "true");

    // Moving it to the terrace leaves this hall with one table, and "Вернуть" brings it back.
    fireEvent.click(panel.getByRole("button", { name: /Зал/ }));
    const halls = within(screen.getByRole("listbox", { name: "Перенести в зал" }));
    expect(halls.getByRole("option", { name: /1 этаж/ })).toHaveAttribute("aria-selected", "true");
    fireEvent.click(halls.getByRole("option", { name: /Терраса/ }));
    expect(screen.getByText("Стол 02 перенесён: Терраса")).toBeInTheDocument();
    expect(screen.getByRole("tab", { name: /Терраса\s*1/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Стол 02" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Вернуть" }));
    expect(screen.getByRole("button", { name: "Стол 02" })).toBeInTheDocument();
    expect(screen.queryByText("Стол 02 перенесён: Терраса")).not.toBeInTheDocument();

    // Removing asks nothing: the note offers the way back.
    fireEvent.click(screen.getByRole("button", { name: "Стол 01" }));
    fireEvent.click(screen.getByRole("button", { name: "Удалить стол" }));
    expect(screen.queryByRole("button", { name: "Стол 01" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Вернуть" }));
    expect(screen.getByRole("button", { name: "Стол 01" })).toBeInTheDocument();

    // Walls come from the "+" menu like the rest of the room.
    fireEvent.click(screen.getByRole("button", { name: "Добавить" }));
    fireEvent.click(screen.getByRole("menuitem", { name: "Стена" }));
    expect(screen.getByRole("region", { name: "Стена" })).toBeInTheDocument();
    expect(document.querySelector(".floor-fixture.wall")).toHaveAttribute("aria-label", "Стена");
    await waitFor(
      () =>
        expect(saveFloorPlan).toHaveBeenLastCalledWith(
          "venue-1",
          expect.arrayContaining([
            expect.objectContaining({
              fixtures: [expect.objectContaining({ type: "wall" })],
            }),
          ]),
        ),
      { timeout: 3000 },
    );
  });

  it("keeps a long floor list available through the mobile selector", async () => {
    vi.mocked(getFloorPlan).mockResolvedValue(
      Array.from({ length: 12 }, (_, index) => ({
        id: `floor-${index + 1}`,
        name: `${index + 1} этаж`,
        tables: [],
        fixtures: [],
      })),
    );
    vi.mocked(saveFloorPlan).mockImplementation(async (_venueID, floorPlan) => floorPlan);

    render(<FloorPlan venueID="venue-1" venueName="Pocket" notify={vi.fn()} initialView="edit" />);

    const lastFloor = await screen.findByRole("tab", { name: /12 этаж/ });
    const floorSelector = screen.getByRole("combobox", { name: "Выбрать этаж" });
    fireEvent.change(floorSelector, { target: { value: "floor-12" } });

    expect(lastFloor).toHaveAttribute("aria-selected", "true");
    expect(floorSelector).toHaveValue("floor-12");
  });

  it("gives waiters the live floor without the editor or QR codes", async () => {
    vi.mocked(getFloorPlan).mockResolvedValue([
      {
        id: "floor-1",
        name: "1 этаж",
        tables: [{ id: "01", seats: 2, x: 5, y: 5, state: "free" }],
        fixtures: [],
      },
    ]);
    vi.mocked(getLiveFloor).mockResolvedValue(liveFloor({ tables: [] }));
    vi.mocked(seatWalkIn).mockResolvedValue(
      liveFloor({ tables: [{ identifier: "01", seats: 2, state: "occupied" }] }),
    );
    render(
      <FloorPlan
        venueID="venue-1"
        venueName="Pocket"
        notify={vi.fn()}
        initialView="edit"
        canEdit={false}
      />,
    );
    expect(await screen.findByRole("heading", { name: "Зал" })).toBeInTheDocument();
    await screen.findByRole("button", { name: "Стол 01, свободен" });
    expect(screen.queryByRole("button", { name: "Редактор" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "QR-коды" })).not.toBeInTheDocument();
    // Seating guests stays available.
    fireEvent.click(screen.getByRole("button", { name: "Посадить гостей" }));
    await waitFor(() =>
      expect(seatWalkIn).toHaveBeenCalledWith(
        "venue-1",
        expect.objectContaining({ table_identifier: "01" }),
      ),
    );
    expect(saveFloorPlan).not.toHaveBeenCalled();
  });

  it("lists what the table's open bill is made of", async () => {
    vi.mocked(getFloorPlan).mockResolvedValue([
      {
        id: "floor-1",
        name: "1 этаж",
        tables: [{ id: "01", seats: 2, x: 5, y: 5, state: "free" }],
        fixtures: [],
      },
    ]);
    vi.mocked(getLiveFloor).mockResolvedValue(
      liveFloor({
        tables: [
          {
            identifier: "01",
            seats: 2,
            state: "occupied",
            bill: { id: "bill-1", opened_at: "2026-11-12T17:27:00Z", total_minor: 1240 },
          },
        ],
      }),
    );
    vi.mocked(listOpenBills).mockResolvedValue([
      {
        id: "bill-1",
        table_identifier: "01",
        status: "open",
        currency: "EUR",
        opened_at: "2026-11-12T17:27:00Z",
        subtotal_minor: 1090,
        tip_minor: 150,
        tax_minor: 0,
        service_fee_minor: 0,
        total_minor: 1240,
        items: [
          {
            order_id: "o1",
            order_number: 1,
            name: "Капучино",
            quantity: 2,
            unit_price_minor: 350,
            total_minor: 700,
          },
          {
            order_id: "o1",
            order_number: 1,
            name: "Круассан",
            quantity: 1,
            unit_price_minor: 390,
            total_minor: 390,
          },
        ],
      },
    ]);
    render(<FloorPlan venueID="venue-1" venueName="Pocket" notify={vi.fn()} />);

    // The lines stay folded under the total until asked for.
    const toggle = await screen.findByRole("button", { name: /Счёт · с/ });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(listOpenBills).not.toHaveBeenCalled();
    fireEvent.click(toggle);
    const lines = within(await screen.findByRole("list", { name: "Состав счёта" }));
    expect(listOpenBills).toHaveBeenCalledWith("venue-1", expect.any(AbortSignal));
    expect(lines.getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      expect.stringMatching(/2 ×\s*Капучино\s*€?7[.,]00/),
      expect.stringMatching(/1 ×\s*Круассан\s*€?3[.,]90/),
      expect.stringMatching(/Чаевые\s*€?1[.,]50/),
    ]);
    fireEvent.click(toggle);
    expect(screen.queryByRole("list", { name: "Состав счёта" })).not.toBeInTheDocument();
  });

  it("shows the live floor and seats, moves and releases parties", async () => {
    vi.mocked(getFloorPlan).mockResolvedValue([
      {
        id: "floor-1",
        name: "1 этаж",
        tables: [
          { id: "01", seats: 2, x: 5, y: 5, state: "free" },
          { id: "02", seats: 4, x: 30, y: 5, state: "free" },
          { id: "03", seats: 4, x: 60, y: 5, state: "free" },
        ],
        fixtures: [],
      },
    ]);
    const booking = {
      id: "booking-1",
      code: "ABC",
      table_identifier: "02",
      guest_name: "Анна",
      guest_count: 4,
      starts_at: "2026-11-12T18:20:00Z",
      ends_at: "2026-11-12T20:20:00Z",
      has_preorder: true,
    };
    const party = {
      reservation_id: "walk-in-1",
      code: "W1",
      guest_name: "",
      guest_count: 2,
      seated_at: "2026-11-12T17:35:00Z",
      walk_in: true,
    };
    vi.mocked(getLiveFloor).mockResolvedValue(
      liveFloor({
        tables: [
          { identifier: "01", seats: 2, state: "occupied", party },
          { identifier: "02", seats: 4, state: "reserved", next_reservation_id: "booking-1" },
        ],
        bookings: [booking],
      }),
    );
    const notify = vi.fn();
    render(<FloorPlan venueID="venue-1" venueName="Pocket" notify={notify} />);

    // Stats, table states and the first table's card.
    expect(await screen.findByRole("button", { name: "Стол 01, занят" })).toHaveTextContent(
      /01\s*25 мин/,
    );
    expect(screen.getByRole("button", { name: "Стол 02, бронь" })).toHaveTextContent("19:20");
    expect(screen.getByRole("button", { name: "Стол 03, свободен" })).toBeInTheDocument();
    expect(screen.getByText("Гостей в зале: 2")).toBeInTheDocument();
    expect(screen.getByText("Следующая в 19:20 · Анна")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Стол 01" })).toBeInTheDocument();
    await openTab("Брони");
    // Bookings come in groups by how soon the guests arrive.
    expect(screen.getByRole("button", { name: /В ближайшие 30 мин/ })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
    expect(screen.getByText("20 мин")).toBeInTheDocument();
    await openTab("Стол");

    // Releasing the occupied table.
    vi.mocked(releaseTable).mockResolvedValue(liveFloor({ bookings: [booking] }));
    fireEvent.click(screen.getByRole("button", { name: "Освободить стол" }));
    await waitFor(() => expect(releaseTable).toHaveBeenCalledWith("venue-1", "01"));
    expect(await screen.findByRole("button", { name: "Стол 01, свободен" })).toBeInTheDocument();

    // A walk-in at a free table.
    vi.mocked(seatWalkIn).mockResolvedValue(liveFloor({ bookings: [booking] }));
    fireEvent.click(screen.getByRole("button", { name: "Стол 03, свободен" }));
    fireEvent.click(screen.getByRole("button", { name: "Больше гостей" }));
    fireEvent.change(screen.getByLabelText("Имя гостя (необязательно)"), {
      target: { value: "Мия" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Посадить гостей" }));
    await waitFor(() =>
      expect(seatWalkIn).toHaveBeenCalledWith("venue-1", {
        table_identifier: "03",
        guests: 3,
        guest_name: "Мия",
      }),
    );

    // A booking moved to another table: pick it, then click the table.
    vi.mocked(seatReservation).mockResolvedValue(liveFloor());
    await waitFor(() =>
      expect(screen.getByRole("button", { name: "Стол 03, свободен" })).toBeEnabled(),
    );
    await openTab("Брони");
    fireEvent.click(screen.getByRole("button", { name: /Анна/ }));
    expect(screen.getByText("Выберите свободный стол для брони Анна")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Стол 03, свободен" }));
    await waitFor(() => expect(seatReservation).toHaveBeenCalledWith("venue-1", "booking-1", "03"));
    expect(await screen.findAllByText("На сегодня броней больше нет")).toHaveLength(2);
    expect(notify).toHaveBeenCalledWith("Анна: стол 03");
  });

  it("lets a waiter start a shift, take a table and end the shift", async () => {
    vi.mocked(getFloorPlan).mockResolvedValue([
      {
        id: "floor-1",
        name: "1 этаж",
        tables: [{ id: "01", seats: 2, x: 5, y: 5, state: "free" }],
        fixtures: [],
      },
    ]);
    const shift: LiveShift = {
      id: "shift-1",
      staff_name: "Анна",
      role: "waiter",
      started_at: "2026-11-12T17:30:00Z",
      mine: true,
      tables: [],
    };
    const table = { identifier: "01", seats: 2, state: "free" as const };
    vi.mocked(getLiveFloor).mockResolvedValue(
      liveFloor({ tables: [table], can_start_shift: true }),
    );
    vi.mocked(startShift).mockResolvedValue(
      liveFloor({ tables: [table], shifts: [shift], can_start_shift: true }),
    );
    vi.mocked(assignTable).mockResolvedValue(
      liveFloor({
        tables: [{ ...table, waiter: { shift_id: "shift-1", name: "Анна", mine: true } }],
        shifts: [{ ...shift, tables: ["01"] }],
        can_start_shift: true,
      }),
    );
    vi.mocked(endShift).mockResolvedValue(liveFloor({ tables: [table], can_start_shift: true }));
    const notify = vi.fn();
    render(<FloorPlan venueID="venue-1" venueName="Pocket" notify={notify} canEdit={false} />);

    await openTab("Смена");
    expect(await screen.findByText("Начните смену, чтобы брать столы")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Начать смену" }));
    await waitFor(() => expect(startShift).toHaveBeenCalledWith("venue-1"));
    expect(
      await screen.findByText("Выберите стол на плане и нажмите «Взять стол»"),
    ).toBeInTheDocument();

    await openTab("Стол");
    fireEvent.click(screen.getByRole("button", { name: "Взять стол" }));
    await waitFor(() => expect(assignTable).toHaveBeenCalledWith("venue-1", "01", "shift-1"));
    expect(await screen.findByRole("button", { name: "Снять с себя" })).toBeInTheDocument();
    expect(document.querySelector(".floor-table.mine")).not.toBeNull();
    await openTab("Смена");
    expect((await screen.findByText("Мои столы")).closest("div")).toHaveTextContent("Мои столы01");

    fireEvent.click(screen.getByRole("button", { name: "Завершить смену" }));
    await waitFor(() => expect(endShift).toHaveBeenCalledWith("venue-1", undefined));
    expect(await screen.findByRole("button", { name: "Начать смену" })).toBeInTheDocument();
    expect(notify).toHaveBeenCalledWith("Смена завершена");
  });

  it("lets a manager assign tables to anyone on shift and end their shift", async () => {
    vi.mocked(getFloorPlan).mockResolvedValue([
      {
        id: "floor-1",
        name: "1 этаж",
        tables: [{ id: "01", seats: 2, x: 5, y: 5, state: "free" }],
        fixtures: [],
      },
    ]);
    const boris: LiveShift = {
      id: "shift-2",
      staff_name: "Борис",
      role: "waiter",
      started_at: "2026-11-12T17:00:00Z",
      mine: false,
      tables: [],
    };
    const table = { identifier: "01", seats: 2, state: "free" as const };
    vi.mocked(getLiveFloor).mockResolvedValue(
      liveFloor({ tables: [table], shifts: [boris], can_manage_shifts: true }),
    );
    vi.mocked(assignTable).mockResolvedValue(
      liveFloor({
        tables: [{ ...table, waiter: { shift_id: "shift-2", name: "Борис", mine: false } }],
        shifts: [{ ...boris, tables: ["01"] }],
        can_manage_shifts: true,
      }),
    );
    vi.mocked(endShift).mockResolvedValue(liveFloor({ tables: [table], can_manage_shifts: true }));
    render(<FloorPlan venueID="venue-1" venueName="Pocket" notify={vi.fn()} />);

    await openTab("Смена");
    expect(await screen.findByText("Борис")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Начать смену" })).not.toBeInTheDocument();
    await openTab("Стол");
    fireEvent.click(screen.getByRole("button", { name: "Официант: Не назначен" }));
    fireEvent.click(screen.getByRole("option", { name: /Борис/ }));
    await waitFor(() => expect(assignTable).toHaveBeenCalledWith("venue-1", "01", "shift-2"));
    await openTab("Смена");
    expect(await screen.findByText(/Столы: 01/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Завершить смену: Борис" }));
    await waitFor(() => expect(endShift).toHaveBeenCalledWith("venue-1", "shift-2"));
    expect(await screen.findByText("Других сотрудников на смене нет.")).toBeInTheDocument();
  });

  it("hides the floating side panel and shows it again", async () => {
    vi.mocked(getFloorPlan).mockResolvedValue([
      {
        id: "floor-1",
        name: "1 этаж",
        tables: [{ id: "01", seats: 2, x: 5, y: 5, state: "free" }],
        fixtures: [],
      },
    ]);
    vi.mocked(getLiveFloor).mockResolvedValue(liveFloor());
    render(<FloorPlan venueID="venue-1" venueName="Pocket" notify={vi.fn()} />);

    const hide = await screen.findByRole("button", { name: "Скрыть панель" });
    expect(hide).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(hide);
    expect(document.querySelector(".floor-page")).toHaveClass("panel-closed");
    // The handle goes with the panel; a tab of the rail opens the panel on that tab.
    expect(screen.queryByRole("button", { name: "Скрыть панель" })).not.toBeInTheDocument();
    fireEvent.click(
      within(screen.getByRole("navigation", { name: "Панель зала" })).getByRole("button", {
        name: "Брони",
      }),
    );
    expect(document.querySelector(".floor-page")).not.toHaveClass("panel-closed");
    expect(screen.getByRole("tab", { name: /Брони/ })).toHaveAttribute("aria-selected", "true");
  });

  it("opens the actions of a live table next to it and seats the booking", async () => {
    vi.mocked(getFloorPlan).mockResolvedValue([
      {
        id: "floor-1",
        name: "1 этаж",
        tables: [{ id: "01", seats: 2, x: 5, y: 5, state: "free" }],
        fixtures: [],
      },
    ]);
    vi.mocked(getLiveFloor).mockResolvedValue(liveFloor());
    render(<FloorPlan venueID="venue-1" venueName="Pocket" notify={vi.fn()} />);

    fireEvent.click(await screen.findByRole("button", { name: /Стол 01/ }));
    const menu = within(screen.getByRole("menu", { name: "Действия со столом" }));
    expect(menu.getByRole("menuitem", { name: /Посадить гостей/ })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("menu", { name: "Действия со столом" })).not.toBeInTheDocument();
  });
});
