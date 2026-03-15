/**
 * Extras fixtures — 2 categories, 5 extras total.
 *
 * Pricing context assumed: 2 adults, 3 nights.
 * All prices are minor currency units (EUR cents).
 *
 * Categories:
 *   FOOD_DRINK  — Breakfast Buffet, Welcome Dinner
 *   TRANSPORT   — Airport Transfer, Bicycle Rental
 *   WELLNESS    — Spa Day Pass
 */
import type {
  Extra,
  ExtraCategoryMeta,
  RoomPhoto,
} from "../../features/booking/types";

// ─── Shared photo helper ──────────────────────────────────────────────────────

function extraPhoto(seed: string, alt: string): RoomPhoto {
  return {
    id:          `photo-extra-${seed}`,
    url:         `https://picsum.photos/seed/${seed}/600/400`,
    srcSet: {
      400: `https://picsum.photos/seed/${seed}/400/267`,
      600: `https://picsum.photos/seed/${seed}/600/400`,
    },
    altText:     alt,
    aspectRatio: 3 / 2,
    isPrimary:   true,
  };
}

// ─── FOOD_DRINK ───────────────────────────────────────────────────────────────

/** PER_PERSON_PER_NIGHT: €25 × 2 adults × 3 nights = €150 */
const breakfastBuffet: Extra = {
  id:           "extra-breakfast-001",
  name:         "Breakfast Buffet",
  description:  "Start every morning with our award-winning buffet breakfast featuring local and international produce, freshly baked pastries, and made-to-order eggs.",
  category:     "FOOD_DRINK",
  photos:       [extraPhoto("breakfast-buffet", "Breakfast buffet spread")],
  pricing: {
    basis:          "PER_PERSON_PER_NIGHT",
    unitPrice:      2_500,   // €25 per person per night
    currency:       "EUR",
    totalForBooking: 15_000, // €25 × 2 × 3
  },
  isQuantifiable: false,
  maxQuantity:    null,
  isOptional:     true,
  availableDates: null,
};

/** PER_PERSON: €60 × 2 adults = €120 */
const welcomeDinner: Extra = {
  id:           "extra-dinner-001",
  name:         "Welcome Dinner",
  description:  "A complimentary three-course welcome dinner at our rooftop restaurant, served on your first evening with a curated selection of regional wines.",
  category:     "FOOD_DRINK",
  photos:       [extraPhoto("welcome-dinner", "Rooftop dining with city views")],
  pricing: {
    basis:          "PER_PERSON",
    unitPrice:      6_000,   // €60 per person
    currency:       "EUR",
    totalForBooking: 12_000, // €60 × 2
  },
  isQuantifiable: false,
  maxQuantity:    null,
  isOptional:     true,
  availableDates: null,
};

// ─── TRANSPORT ────────────────────────────────────────────────────────────────

/** PER_STAY: €45 flat, quantifiable (e.g. one-way × 2 = both directions) */
const airportTransfer: Extra = {
  id:           "extra-transfer-001",
  name:         "Airport Transfer",
  description:  "Shared door-to-door shuttle between the city airport and the hotel. Operates every 30 minutes; pick-up time confirmed 24 hours before arrival.",
  category:     "TRANSPORT",
  photos:       [extraPhoto("airport-transfer", "Private airport shuttle van")],
  pricing: {
    basis:          "PER_STAY",
    unitPrice:      4_500,   // €45 flat per booking
    currency:       "EUR",
    totalForBooking: 4_500,
  },
  isQuantifiable: true,
  maxQuantity:    2,         // 1 = arrival only, 2 = arrival + departure
  isOptional:     true,
  availableDates: null,
};

/** PER_PERSON_PER_NIGHT: €15 × 2 adults × 3 nights = €90 */
const bicycleRental: Extra = {
  id:           "extra-bicycle-001",
  name:         "Bicycle Rental",
  description:  "Hire a quality city bicycle for the duration of your stay. Includes helmet, lock, and a city cycle-route map. Available for collection from the hotel concierge.",
  category:     "TRANSPORT",
  photos:       [extraPhoto("bicycle-rental", "City bicycles in hotel courtyard")],
  pricing: {
    basis:          "PER_PERSON_PER_NIGHT",
    unitPrice:      1_500,   // €15 per person per night
    currency:       "EUR",
    totalForBooking: 9_000,  // €15 × 2 × 3
  },
  isQuantifiable: false,
  maxQuantity:    null,
  isOptional:     true,
  availableDates: null,
};

// ─── WELLNESS ─────────────────────────────────────────────────────────────────

/** PER_PERSON: €85 × 2 adults = €170 */
const spaDayPass: Extra = {
  id:           "extra-spa-001",
  name:         "Spa Day Pass",
  description:  "Full-day access to our thermal pools, steam room, sauna, and fitness centre. Includes one 30-minute signature back massage per person.",
  category:     "WELLNESS",
  photos:       [extraPhoto("spa-day-pass", "Thermal pool and spa area")],
  pricing: {
    basis:          "PER_PERSON",
    unitPrice:      8_500,   // €85 per person
    currency:       "EUR",
    totalForBooking: 17_000, // €85 × 2
  },
  isQuantifiable: false,
  maxQuantity:    null,
  isOptional:     true,
  availableDates: null,
};

// ─── Category metadata ────────────────────────────────────────────────────────

export const mockExtraCategories: ExtraCategoryMeta[] = [
  {
    category: "FOOD_DRINK",
    label:    "Food & Drink",
    extraIds: [breakfastBuffet.id, welcomeDinner.id],
  },
  {
    category: "TRANSPORT",
    label:    "Transport",
    extraIds: [airportTransfer.id, bicycleRental.id],
  },
  {
    category: "WELLNESS",
    label:    "Wellness",
    extraIds: [spaDayPass.id],
  },
];

// ─── Exports ──────────────────────────────────────────────────────────────────

export const mockExtras: Extra[] = [
  breakfastBuffet,
  welcomeDinner,
  airportTransfer,
  bicycleRental,
  spaDayPass,
];

export const mockExtraMap: Record<string, Extra> = Object.fromEntries(
  mockExtras.map((e) => [e.id, e])
);
