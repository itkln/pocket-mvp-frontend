import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { useAppShell } from "./use-app-shell";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

it("marks failed actions as errors so the toast never reads as a success", () => {
  const { result } = renderHook(() => useAppShell("scope"));
  act(() => result.current.notify("Заказ отдан"));
  expect(result.current.toast).toEqual({ message: "Заказ отдан", tone: "info" });
  act(() => result.current.notifyError("Заказ уже изменил другой сотрудник"));
  expect(result.current.toast).toEqual({
    message: "Заказ уже изменил другой сотрудник",
    tone: "error",
  });
});

it("does not let an older toast's timer hide a newer one", () => {
  const { result } = renderHook(() => useAppShell("scope"));
  act(() => result.current.notify("Первое"));
  act(() => vi.advanceTimersByTime(2000));
  act(() => result.current.notifyError("Второе"));
  act(() => vi.advanceTimersByTime(500));
  expect(result.current.toast?.message).toBe("Второе");
  act(() => vi.advanceTimersByTime(2000));
  expect(result.current.toast).toBeNull();
});

it("lists a table asking for the bill and shows it as the banner", () => {
  const { result } = renderHook(() => useAppShell("scope"));
  act(() =>
    result.current.notifyBillCalls([
      {
        id: "bill-07",
        table_identifier: "07",
        payment_requested_at: "2026-11-12T19:00:00Z",
      } as Parameters<typeof result.current.notifyBillCalls>[0][number],
    ]),
  );
  expect(result.current.orderBanner).toMatchObject({
    billID: "bill-07",
    message: "Стол {number} просит рассчитать",
    messageParams: { number: "07" },
  });
  act(() => vi.advanceTimersByTime(8000));
  expect(result.current.orderBanner).toBeUndefined();
  expect(result.current.notifications).toHaveLength(1);
});
