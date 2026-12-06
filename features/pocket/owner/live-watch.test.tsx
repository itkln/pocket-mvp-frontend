import { act, render, waitFor } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { listOpenBills, type OpenTableBill, type OwnerOrder } from "../../../lib/owner-api";
import { VenueLiveWatch } from "./live-watch";
import { forgetBillCalls } from "./table-bills";

vi.mock("../../../lib/owner-api", async (original) => ({
  ...(await original<object>()),
  listOpenBills: vi.fn(),
}));
const order: OwnerOrder = {
  allowed_actions: [],
  id: "seen",
  number: 41,
  channel: "dine_in",
  source: "Стол 01",
  total_minor: 1200,
  currency: "EUR",
  status: "new",
  created_at: "2026-11-01T12:00:00Z",
  notes: "",
  items: [{ name: "Суп", quantity: 1, unit_price_minor: 1200 }],
};
const workspace = {
  venueID: "venue",
  readScope: "user:venue",
  onArrivals: vi.fn(),
  orders: [order],
  refreshOrders: vi.fn(),
};
vi.mock("./context", () => ({ useOwnerWorkspace: () => workspace }));
const bill = (id: string, table: string, called: string | null): OpenTableBill =>
  ({
    id,
    table_identifier: table,
    status: "open",
    currency: "EUR",
    opened_at: "2026-11-12T18:00:00Z",
    payment_requested_at: called,
    total_minor: 1200,
    items: [],
  }) as unknown as OpenTableBill;
const poll = () =>
  act(async () => {
    document.dispatchEvent(new Event("visibilitychange"));
  });

beforeEach(() => {
  vi.clearAllMocks();
  forgetBillCalls();
});

it("announces orders and bill calls that arrive while staff are on another screen", async () => {
  const fresh = { ...order, id: "fresh", number: 42 };
  workspace.refreshOrders
    .mockResolvedValueOnce([order])
    .mockResolvedValueOnce([order, fresh])
    .mockResolvedValue([order, fresh]);
  vi.mocked(listOpenBills)
    .mockResolvedValueOnce([bill("b1", "03", "2026-11-12T19:00:00Z")])
    .mockResolvedValueOnce([
      bill("b1", "03", "2026-11-12T19:00:00Z"),
      bill("b2", "07", "2026-11-12T19:05:00Z"),
    ])
    .mockResolvedValue([
      bill("b1", "03", "2026-11-12T19:00:00Z"),
      bill("b2", "07", "2026-11-12T19:05:00Z"),
    ]);
  const onBillCalls = vi.fn();
  render(<VenueLiveWatch onBillCalls={onBillCalls} />);
  await waitFor(() => expect(listOpenBills).toHaveBeenCalledTimes(1));
  // What was already known (the queue on screen, calls before this look) does not ring again.
  expect(workspace.onArrivals).not.toHaveBeenCalled();
  expect(onBillCalls).not.toHaveBeenCalled();
  await poll();
  await waitFor(() => expect(workspace.onArrivals).toHaveBeenCalledWith([fresh]));
  expect(onBillCalls).toHaveBeenCalledWith([bill("b2", "07", "2026-11-12T19:05:00Z")]);
  await poll();
  await waitFor(() => expect(listOpenBills).toHaveBeenCalledTimes(3));
  expect(workspace.onArrivals).toHaveBeenCalledTimes(1);
  expect(onBillCalls).toHaveBeenCalledTimes(1);
});
