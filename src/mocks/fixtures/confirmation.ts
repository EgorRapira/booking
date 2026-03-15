/**
 * Confirmation fixture — used by POST /bookings (success) and
 * GET /bookings/:ref handlers.
 *
 * Represents a confirmed 3-night stay (2026-06-15 → 2026-06-18)
 * in the Deluxe King Room on the Flexible Rate.
 */
import type { BookingConfirmation } from "../../features/booking/types";
import { mockRooms } from "./rooms";
import { ratesForKing } from "./rates";
import { mockExtras } from "./extras";

const [kingRoom]      = mockRooms;
const [flexibleRate]  = ratesForKing;
const [breakfastExtra] = mockExtras; // Breakfast Buffet

export const MOCK_BOOKING_REF = "BK-2026-00042";

export const mockConfirmation: BookingConfirmation = {
  bookingRef:  MOCK_BOOKING_REF,
  status:      "CONFIRMED",

  hotel: {
    id:           "hotel-grand-001",
    name:         "The Grand Hotel",
    address:      "12 Promenade des Anglais, 06000 Nice, France",
    checkInTime:  "15:00",
    checkOutTime: "11:00",
    phone:        "+33 4 93 16 64 00",
    email:        "reservations@thegrandhotel.example",
  },

  room:  kingRoom,
  rate:  flexibleRate,

  extras: [
    { extra: breakfastExtra, quantity: 1 },
  ],

  guestDetails: {
    firstName: "Alex",
    lastName:  "Müller",
    email:     "alex.mueller@example.com",
    phone:     "+49 170 123 4567",
  },

  checkIn:     "2026-06-15",
  checkOut:    "2026-06-18",
  nights:      3,
  totalGuests: 2,

  // Flexible Rate (54 000) + Breakfast Buffet (15 000) = 69 000
  totalPrice: 69_000,
  currency:   "EUR",

  priceBreakdown: [
    {
      label:          "Deluxe King Room × 3 nights",
      amount:         54_000,
      isDiscount:     false,
      isMandatoryFee: false,
    },
    {
      label:          "Breakfast Buffet",
      amount:         15_000,
      isDiscount:     false,
      isMandatoryFee: false,
    },
  ],

  cancellationPolicy: flexibleRate.cancellationPolicy,

  createdAt:                 "2026-03-15T10:42:00Z",
  confirmationEmailSentTo:   "alex.mueller@example.com",
};
