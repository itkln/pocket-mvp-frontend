import type { Locale } from "../features/pocket/locales";
import { apiRequest } from "./api-client";

export type PilotIntent = "pilot" | "contact";
export const contactChannels = ["telegram", "whatsapp", "email"] as const;
export type ContactChannel = (typeof contactChannels)[number];
export type PilotRequestInput = {
  intent: PilotIntent;
  name: string;
  channel: ContactChannel;
  contact: string;
  venue: string;
  message: string;
  locale: Locale;
  consent: boolean;
  website: string;
};

export const sendPilotRequest = (input: PilotRequestInput) =>
  apiRequest<void>("/public/pilot-requests", { method: "POST", body: JSON.stringify(input) });

// A phone needs its country code, or it cannot be opened in a messenger.
const isPhone = (value: string) => /^(\+|00)[1-9]\d{7,14}$/.test(value.replace(/[\s().-]/g, ""));

// The server decides; this only catches typos before sending.
export function isContact(channel: ContactChannel, input: string) {
  const value = input.trim();
  if (channel === "email") return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  if (isPhone(value)) return true;
  if (channel === "whatsapp") return false;
  const name = value.replace(/^(https?:\/\/)?(t|telegram)\.me\//i, "").replace(/\/$/, "");
  return /^@?[a-z]\w{3,31}$/i.test(name);
}
