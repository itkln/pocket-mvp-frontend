import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AnalyticsScreen } from "./analytics";
import { getOwnerAnalytics, type OwnerAnalytics } from "../../../lib/owner-api";

vi.mock("../../../lib/owner-api", () => ({ getOwnerAnalytics: vi.fn() }));
vi.mock("./context", () => ({
  useOwnerWorkspace: () => ({ venueID: "venue-1", dashboard: { average_rating: 4.5 } }),
}));

const report = (changes: Partial<OwnerAnalytics> = {}): OwnerAnalytics => ({
  period: "7d",
  from: "2026-11-11T23:00:00Z",
  to: "2026-11-18T12:00:00Z",
  timezone: "Europe/Bratislava",
  currency: "EUR",
  paid_minor: 5500,
  refunded_minor: 1000,
  revenue_minor: 4500,
  payments: 2,
  average_check_minor: 2250,
  orders: 4,
  cancelled_orders: 1,
  days: [
    { date: "2026-11-17", revenue_minor: 500, orders: 1 },
    { date: "2026-11-18", revenue_minor: 4000, orders: 3 },
  ],
  channels: [{ channel: "dine_in", orders: 3, total_minor: 4000 }],
  popular: [
    { menu_item_id: "soup", name: "Суп", quantity: 5, total_minor: 2500 },
    { menu_item_id: "steak", name: "Стейк", quantity: 3, total_minor: 6000 },
  ],
  ...changes,
});

beforeEach(() => {
  vi.clearAllMocks();
});

describe("AnalyticsScreen", () => {
  it("shows revenue net of refunds, the days and dishes ranked by sales", async () => {
    vi.mocked(getOwnerAnalytics).mockResolvedValue(report());
    render(<AnalyticsScreen />);

    await waitFor(() => expect(getOwnerAnalytics).toHaveBeenCalledWith("venue-1", "7d"));
    expect(await screen.findByText("Оплачено €55.00, возвраты €10.00")).toBeInTheDocument();
    expect(screen.getByText("Отменено: 1")).toBeInTheDocument();
    expect(screen.getByText("По времени заведения (Europe/Bratislava)")).toBeInTheDocument();
    expect(document.querySelectorAll(".analytics-bars > li")).toHaveLength(2);
    const dishes = [...document.querySelectorAll(".popular-row strong")].map(
      (row) => row.textContent,
    );
    expect(dishes).toEqual(["Суп", "Стейк"]);
    expect(screen.getByText("Продано: 5")).toBeInTheDocument();
  });

  it("loads another period when it is picked", async () => {
    vi.mocked(getOwnerAnalytics).mockResolvedValueOnce(report());
    vi.mocked(getOwnerAnalytics).mockResolvedValueOnce(
      report({
        period: "today",
        days: [{ date: "2026-11-18", revenue_minor: 4000, orders: 3 }],
        refunded_minor: 0,
        paid_minor: 4000,
        revenue_minor: 4000,
        popular: [],
      }),
    );
    render(<AnalyticsScreen />);
    await screen.findByText("Суп");

    fireEvent.click(screen.getByRole("tab", { name: "Сегодня" }));
    await waitFor(() => expect(getOwnerAnalytics).toHaveBeenLastCalledWith("venue-1", "today"));
    expect(
      await screen.findByText("Популярные блюда появятся после первых заказов за период."),
    ).toBeInTheDocument();
    // One day needs no chart.
    expect(document.querySelector(".analytics-bars")).toBeNull();
    expect(screen.getAllByText("Оплаты за вычетом возвратов").length).toBeGreaterThan(0);
  });
});
