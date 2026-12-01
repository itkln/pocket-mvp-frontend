import { apiRequest } from "./api-client";

// The staff's bookings list: a day's bookings in every status, with their preorders (V-18).
export type BookingStatus = "confirmed" | "seated" | "completed" | "cancelled" | "no_show";
export type BookingPreorder = {
  order_number: number;
  status: string;
  total_minor: number;
  items: { name: string; quantity: number; unit_price_minor: number }[];
};
export type DayBooking = {
  id: string;
  code: string;
  status: BookingStatus;
  table_identifier: string;
  guest_name: string;
  guest_phone?: string;
  guest_email?: string;
  guest_count: number;
  starts_at: string;
  ends_at: string;
  seated_at?: string;
  notes?: string;
  preorder?: BookingPreorder;
};
// How many bookings a date holds, cancelled ones aside: the day strip's counts.
export type DayCount = { date: string; count: number };
export type BookingDay = {
  // The venue's local date, YYYY-MM-DD.
  date: string;
  now: string;
  timezone: string;
  currency: string;
  bookings: DayBooking[];
  // Seven dates centred on this one.
  week?: DayCount[];
};

const bookingsPath = (venueID: string, suffix = "") => `/venues/${venueID}/bookings${suffix}`;

// Without a date the server answers with today in the venue's time zone.
export const getBookingDay = async (venueID: string, date = "") =>
  (
    await apiRequest<{ day: BookingDay }>(
      bookingsPath(venueID, date ? `?date=${encodeURIComponent(date)}` : ""),
    )
  ).day;

// Cancels a booking and drops its untouched preorder; answers with the booking's day.
export const cancelBooking = async (venueID: string, reservationID: string) =>
  (
    await apiRequest<{ day: BookingDay }>(bookingsPath(venueID, `/${reservationID}/cancel`), {
      method: "POST",
    })
  ).day;

// Marks the guests absent after the booked time.
export const markBookingNoShow = async (venueID: string, reservationID: string) =>
  (
    await apiRequest<{ day: BookingDay }>(bookingsPath(venueID, `/${reservationID}/no-show`), {
      method: "POST",
    })
  ).day;
