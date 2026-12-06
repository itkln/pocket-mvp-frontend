import type { TipSelection } from "./gratuity";
import type { LegalDetails } from "./legal-details";
import { apiRequest } from "./api-client";
export type TableContext = {
  venue_name?: string;
  venue_id: string;
  table_id: string;
  table_identifier: string;
  version: number;
  currency: string;
  ordering_enabled: boolean;
};
export type TableQRCode = TableContext & { url: string };
export type TableOrder = {
  venue_id?: string;
  table_qr_version?: number;
  id: string;
  number: number;
  status: string;
  table_identifier: string;
  total_minor: number;
  subtotal_minor?: number;
  tip_minor?: number;
  currency: string;
  notes: string;
  created_at: string;
  // The settled visit this order belongs to, once its receipt can be read.
  receipt_bill_id?: string;
  items: {
    menu_item_id?: string;
    modifiers?: unknown[];
    name: string;
    quantity: number;
    unit_price_minor: number;
  }[];
};
export type TableOrderInput = {
  tip?: TipSelection;
  expected_total_minor?: number;
  token: string;
  idempotency_key: string;
  notes: string;
  items: { menu_item_id: string; quantity: number; expected_price_minor: number }[];
};
const post = <T>(path: string, body: unknown, signal?: AbortSignal) =>
  apiRequest<T>(path, { method: "POST", body: JSON.stringify(body), signal, cache: "no-store" });
export const resolveTableQR = async (token: string, signal?: AbortSignal) =>
  (await post<{ table: TableContext }>("/public/table-qr/resolve", { token }, signal)).table;
export type TableBill = {
  id: string;
  venue_id: string;
  table_id: string;
  table_identifier?: string;
  status: "open" | "payment_pending";
  currency: string;
  opened_at: string;
  // When a guest called the staff to settle; the call is not a payment.
  payment_requested_at?: string | null;
  subtotal_minor: number;
  // Includes guest_tip_minor: the tip chosen on the bill when calling the staff.
  tip_minor: number;
  guest_tip_minor?: number;
  tax_minor: number;
  service_fee_minor: number;
  total_minor: number;
  items: {
    order_id: string;
    order_number: number;
    // Missing when the dish has left the menu (or on older servers).
    menu_item_id?: string;
    name: string;
    quantity: number;
    unit_price_minor: number;
    total_minor: number;
  }[];
};
export const getTableBill = async (token: string, signal?: AbortSignal) =>
  (await post<{ bill: TableBill | null }>("/public/table-bill", { token }, signal)).bill;
// Asks the staff to come and settle the current visit, with the guest's tip: the staff collect
// it with the bill. Repeated calls keep the first call time.
export const callTableStaff = async (token: string, tip?: TipSelection) =>
  (await post<{ bill: TableBill }>("/public/table-bill/call-staff", { token, tip })).bill;
// A settled visit as it was when paid; only a guest who ordered in it may read it.
export type TableReceipt = {
  number: string;
  venue_name: string;
  venue_address: string;
  timezone: string;
  seller: LegalDetails | null;
  table_identifier: string;
  currency: string;
  opened_at: string;
  paid_at: string;
  method: string;
  items: { name: string; quantity: number; unit_price_minor: number; total_minor: number }[];
  subtotal_minor: number;
  tip_minor: number;
  tax_minor: number;
  service_fee_minor: number;
  total_minor: number;
};
export const getTableReceipt = async (billID: string, signal?: AbortSignal) =>
  (await post<{ receipt: TableReceipt }>("/public/table-receipt", { bill_id: billID }, signal))
    .receipt;
export const issueTableQR = async (venueID: string, identifier: string, rotate = false) =>
  (
    await post<{ qr: TableQRCode }>(`/venues/${encodeURIComponent(venueID)}/table-qr`, {
      table_identifier: identifier,
      rotate,
    })
  ).qr;
export const createTableOrder = async (input: TableOrderInput) =>
  (await post<{ order: TableOrder }>("/public/table-orders", input)).order;
export const lookupTableOrder = async (token: string, key: string, signal?: AbortSignal) =>
  (
    await post<{ order: TableOrder }>(
      "/public/table-orders/lookup",
      { token, idempotency_key: key },
      signal,
    )
  ).order;

export type VenueOrderHistory = {
  orders: TableOrder[];
  next_cursor?: string;
  scope_key: string;
  scope: "account" | "device";
};
export const getVenueOrderHistory = (
  venueID: string,
  options: { legacyKeys?: string[]; cursor?: string; signal?: AbortSignal } = {},
) =>
  post<VenueOrderHistory>(
    "/public/table-orders/history",
    { venue_id: venueID, legacy_keys: options.legacyKeys ?? [], cursor: options.cursor ?? "" },
    options.signal,
  );
