import type { Locale } from "../features/pocket/locales";
import { apiRequest } from "./api-client";

export type PilotIntent = "pilot" | "contact";
export type PilotRequestInput = {
  intent: PilotIntent;
  name: string;
  email: string;
  venue: string;
  message: string;
  locale: Locale;
  consent: boolean;
  website: string;
};

export const sendPilotRequest = (input: PilotRequestInput) =>
  apiRequest<void>("/public/pilot-requests", { method: "POST", body: JSON.stringify(input) });

export const isEmail = (value: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
