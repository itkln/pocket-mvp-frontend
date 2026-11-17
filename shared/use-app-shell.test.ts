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
