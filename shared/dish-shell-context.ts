"use client";

import { createContext, useContext } from "react";
import type { AuthUser } from "../lib/auth-api";
import type { TableOrder } from "../lib/table-orders-api";

// What the Dish layout shares with the pages under /r/[venueID] and /qr/[token].
export type DishShell = {
  venueID?: string;
  qrToken?: string;
  basePath: string;
  user: AuthUser | null;
  setUser: (user: AuthUser) => void;
  notify: (message: string) => void;
  menuQuery: string;
  navigate: (screen: string) => void;
  signOut: () => void;
  editProfile: () => void;
  openSettings: (page: "menu" | "language") => void;
  // Back from an account page: the page it was opened over, with the phone menu sheet open again.
  backToMenu: () => void;
  // Order history of this venue; guests who are not signed in are asked to sign in.
  openHistory: () => void;
  // A past order the guest chose to repeat from the table home history; the table menu opens its
  // review (current prices and availability) and then clears it.
  repeatOrder: TableOrder | null;
  takeRepeat: (handle: (order: TableOrder) => void) => void;
};

export const DishShellContext = createContext<DishShell | null>(null);

export function useDishShell() {
  const shell = useContext(DishShellContext);
  if (!shell) throw new Error("Dish pages must be rendered inside the Dish layout");
  return shell;
}
