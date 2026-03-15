/**
 * Room category fixtures.
 *
 * Covers three availability states required by the spec:
 *   mockRooms[0] — AVAILABLE  (Deluxe King Room)
 *   mockRooms[1] — LIMITED    (Superior Twin Room, 2 units left)
 *   mockRooms[2] — SOLD_OUT   (Junior Suite)
 *
 * All prices are in minor currency units (EUR cents).
 * Photos use Picsum stable-seed URLs so they render in the browser.
 */
import type { RoomCategory, RoomPhoto, AmenityGroup } from "../../features/booking/types";

// ─── Shared photo helpers ─────────────────────────────────────────────────────

function photo(
  id: string,
  seed: string,
  altText: string,
  isPrimary = false
): RoomPhoto {
  return {
    id,
    url: `https://picsum.photos/seed/${seed}/800/600`,
    srcSet: {
      400:  `https://picsum.photos/seed/${seed}/400/300`,
      800:  `https://picsum.photos/seed/${seed}/800/600`,
      1200: `https://picsum.photos/seed/${seed}/1200/900`,
    },
    altText,
    aspectRatio: 4 / 3,
    isPrimary,
  };
}

// ─── Shared amenity groups ────────────────────────────────────────────────────

const connectivityAmenities: AmenityGroup = {
  category: "CONNECTIVITY",
  items: [
    { id: "wifi",      name: "Free Wi-Fi",       iconKey: "wifi",       isHighlighted: true  },
    { id: "desk",      name: "Work desk",         iconKey: "desk",       isHighlighted: false },
  ],
};

const bathroomAmenities: AmenityGroup = {
  category: "BATHROOM",
  items: [
    { id: "shower",    name: "Rain shower",       iconKey: "shower",     isHighlighted: true  },
    { id: "bath",      name: "Bathtub",           iconKey: "bath",       isHighlighted: false },
    { id: "toiletries",name: "Luxury toiletries", iconKey: "spa",        isHighlighted: false },
  ],
};

const climateAmenities: AmenityGroup = {
  category: "CLIMATE",
  items: [
    { id: "ac",        name: "Air conditioning",  iconKey: "ac",         isHighlighted: false },
    { id: "heating",   name: "Heating",           iconKey: "heating",    isHighlighted: false },
  ],
};

const entertainmentAmenities: AmenityGroup = {
  category: "ENTERTAINMENT",
  items: [
    { id: "smart-tv",  name: "55\" Smart TV",     iconKey: "tv",         isHighlighted: true  },
    { id: "minibar",   name: "Mini-bar",          iconKey: "minibar",    isHighlighted: false },
  ],
};

// ─── Room fixtures ────────────────────────────────────────────────────────────

/** AVAILABLE — standard double/king room */
const deluxeKingRoom: RoomCategory = {
  id: "room-king-001",
  name: "Deluxe King Room",
  description:
    "Spacious 35 m² room with a king-size bed and sweeping city views from the fourth floor. Features a marble en-suite bathroom with rain shower and separate soaking tub.",
  sizeSqm: 35,
  maxOccupancy: 3,
  maxAdults: 2,
  maxChildren: 1,
  bedConfiguration: [{ type: "KING", count: 1 }],
  view: "CITY",
  floor: 4,
  photos: [
    photo("king-001-hero",  "king-room-main",  "Deluxe King Room — king bed with city view", true),
    photo("king-001-bath",  "king-room-bath",  "Marble en-suite with rain shower"),
    photo("king-001-desk",  "king-room-desk",  "Work desk and seating area"),
  ],
  amenities: [connectivityAmenities, bathroomAmenities, climateAmenities, entertainmentAmenities],
  priceFrom: 18_000,   // €180 / night
  currency: "EUR",
  availableUnits: 12,
  availabilityStatus: "AVAILABLE",
};

/** LIMITED — twin room, only 2 units remaining */
const superiorTwinRoom: RoomCategory = {
  id: "room-twin-001",
  name: "Superior Twin Room",
  description:
    "28 m² garden-view room configured with two single beds — ideal for friends or colleagues travelling together. Located on the second floor with direct garden access.",
  sizeSqm: 28,
  maxOccupancy: 2,
  maxAdults: 2,
  maxChildren: 0,
  bedConfiguration: [{ type: "TWIN", count: 2 }],
  view: "GARDEN",
  floor: 2,
  photos: [
    photo("twin-001-hero",  "twin-room-main",  "Superior Twin Room — two single beds facing the garden", true),
    photo("twin-001-bath",  "twin-room-bath",  "Modern bathroom with walk-in shower"),
  ],
  amenities: [connectivityAmenities, bathroomAmenities, climateAmenities],
  priceFrom: 14_000,   // €140 / night
  currency: "EUR",
  availableUnits: 2,
  availabilityStatus: "LIMITED",
};

/** SOLD_OUT — suite, fully booked for the searched dates */
const juniorSuite: RoomCategory = {
  id: "room-suite-001",
  name: "Junior Suite",
  description:
    "52 m² sea-view suite on the seventh floor featuring a separate lounge area, king-size bed, and an oversized bathroom with a freestanding copper bathtub.",
  sizeSqm: 52,
  maxOccupancy: 3,
  maxAdults: 2,
  maxChildren: 1,
  bedConfiguration: [{ type: "KING", count: 1 }, { type: "SOFA_BED", count: 1 }],
  view: "SEA",
  floor: 7,
  photos: [
    photo("suite-001-hero",  "suite-room-main",  "Junior Suite — lounge with sea panorama", true),
    photo("suite-001-bed",   "suite-room-bed",   "King bedroom with sunset view"),
    photo("suite-001-bath",  "suite-room-bath",  "Freestanding copper bathtub"),
    photo("suite-001-lounge","suite-room-lounge","Separate seating area"),
  ],
  amenities: [
    connectivityAmenities,
    bathroomAmenities,
    climateAmenities,
    entertainmentAmenities,
    {
      category: "FOOD_DRINK",
      items: [
        { id: "nespresso", name: "Nespresso machine", iconKey: "coffee", isHighlighted: false },
        { id: "welcome",   name: "Welcome fruit basket", iconKey: "fruit", isHighlighted: false },
      ],
    },
  ],
  priceFrom: 28_000,   // €280 / night
  currency: "EUR",
  availableUnits: 0,
  availabilityStatus: "SOLD_OUT",
};

// ─── Exports ──────────────────────────────────────────────────────────────────

export const mockRooms: RoomCategory[] = [
  deluxeKingRoom,
  superiorTwinRoom,
  juniorSuite,
];

/** Lookup by id — used by room detail and rates handlers */
export const mockRoomMap: Record<string, RoomCategory> = Object.fromEntries(
  mockRooms.map((r) => [r.id, r])
);
