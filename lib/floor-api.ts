import { apiRequest } from "./api-client";

// The venue's live floor: who sits where and which bookings are expected today.
export type LiveParty = {
  reservation_id: string;
  code: string;
  guest_name: string;
  guest_count: number;
  seated_at: string;
  walk_in: boolean;
};
export type LiveBill = { id: string; opened_at: string; total_minor: number };
export type LiveTableState = "free" | "occupied" | "reserved";
export type LiveTable = {
  identifier: string;
  seats: number;
  state: LiveTableState;
  party?: LiveParty;
  bill?: LiveBill;
  next_reservation_id?: string;
  waiter?: LiveWaiter;
};
// The staff member serving a table on their current shift.
export type LiveWaiter = { shift_id: string; name: string; mine: boolean };
// An open shift at the venue with the tables assigned to it.
export type LiveShift = {
  id: string;
  staff_name: string;
  role: string;
  started_at: string;
  mine: boolean;
  tables: string[];
};
export type LiveBooking = {
  id: string;
  code: string;
  table_identifier: string;
  guest_name: string;
  guest_phone?: string;
  guest_count: number;
  starts_at: string;
  ends_at: string;
  notes?: string;
  has_preorder: boolean;
};
export type LiveFloor = {
  now: string;
  timezone: string;
  currency: string;
  tables: LiveTable[];
  bookings: LiveBooking[];
  shifts: LiveShift[];
  can_start_shift: boolean;
  can_manage_shifts: boolean;
};

const floorPath = (venueID: string, suffix = "") => `/venues/${venueID}/floor${suffix}`;
const post = async (path: string, body: unknown) =>
  (await apiRequest<{ floor: LiveFloor }>(path, { method: "POST", body: JSON.stringify(body) }))
    .floor;

export const getLiveFloor = async (venueID: string) =>
  (await apiRequest<{ floor: LiveFloor }>(floorPath(venueID))).floor;

// Seats a booked party; without a table it takes the one it booked.
export const seatReservation = (venueID: string, reservationID: string, tableIdentifier = "") =>
  post(floorPath(venueID, `/reservations/${reservationID}/seat`), {
    table_identifier: tableIdentifier,
  });

// Seats a party that came without a booking.
export const seatWalkIn = (
  venueID: string,
  input: { table_identifier: string; guests: number; guest_name?: string },
) => post(floorPath(venueID, "/walk-ins"), input);

// Frees a table after its party left.
export const releaseTable = (venueID: string, tableIdentifier: string) =>
  post(floorPath(venueID, "/release"), { table_identifier: tableIdentifier });

// Opens the caller's shift.
export const startShift = (venueID: string) => post(floorPath(venueID, "/shift/start"), {});

// Ends the caller's shift, or a colleague's one (managers and the owner).
export const endShift = (venueID: string, shiftID = "") =>
  post(floorPath(venueID, "/shift/end"), { shift_id: shiftID });

// Gives a table to an open shift; an empty shift takes the table's waiter away.
export const assignTable = (venueID: string, tableIdentifier: string, shiftID: string) =>
  post(floorPath(venueID, "/assign"), { table_identifier: tableIdentifier, shift_id: shiftID });
