"use client";

import { useEffect } from "react";
import { listOpenBills, type OpenTableBill } from "../../../lib/owner-api";
import { useOwnerWorkspace } from "./context";
import { noticeBillCalls, useBillCallSound } from "./table-bills";
import { useOrderArrivals } from "./use-order-arrivals";

const refreshEvery = 5_000;

// Keeps the venue live on the screens other than the orders desk: new orders and tables asking
// for the bill ring and show the shell's banner, and the sidebar counter follows the queue.
// The orders desk watches the same things itself, so this is not mounted there.
export function VenueLiveWatch({ onBillCalls }: { onBillCalls: (bills: OpenTableBill[]) => void }) {
  const { venueID, readScope, onArrivals, orders, refreshOrders } = useOwnerWorkspace();
  const { reconcile } = useOrderArrivals(readScope, onArrivals, orders);
  const ring = useBillCallSound();

  useEffect(() => {
    if (!venueID) return;
    let active = true;
    let busy = false;
    const tick = async () => {
      if (busy || document.visibilityState === "hidden" || !navigator.onLine) return;
      busy = true;
      try {
        const [snapshot, bills] = await Promise.all([
          refreshOrders().catch(() => undefined),
          listOpenBills(venueID).catch(() => undefined),
        ]);
        if (!active) return;
        if (snapshot) reconcile(snapshot);
        if (bills) {
          const added = noticeBillCalls(venueID, bills);
          if (added.length) {
            ring();
            onBillCalls(added);
          }
        }
      } finally {
        busy = false;
      }
    };
    void tick();
    const timer = window.setInterval(tick, refreshEvery);
    document.addEventListener("visibilitychange", tick);
    window.addEventListener("online", tick);
    return () => {
      active = false;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", tick);
      window.removeEventListener("online", tick);
    };
  }, [venueID, refreshOrders, reconcile, ring, onBillCalls]);

  return null;
}
