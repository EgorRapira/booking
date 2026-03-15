/**
 * RoomCard
 *
 * List-view card for a room category. Shows hero photo, name, bed config,
 * highlights amenities (first 5, expandable), availability badge, and
 * a "from" price with CTA.
 *
 * SOLD_OUT rooms are visually muted; the CTA is disabled.
 * Covers: FR-011 (room list), FR-015 (sold-out state), FR-016 (gallery)
 */
import { memo, type FC } from "react";
import type { RoomCategory } from "../../types";
import AvailabilityBadge from "../AvailabilityBadge";
import PriceDisplay      from "../PriceDisplay";
import SelectRoomButton  from "../SelectRoomButton";
import RoomGallery       from "../RoomGallery";
import RoomAmenities     from "../RoomAmenities";
import styles from "./RoomCard.module.scss";

export interface RoomCardProps {
  room: RoomCategory;
  /** Number of nights (used in price label) */
  nights: number;
  onSelect: (room: RoomCategory) => void;
}

const RoomCard: FC<RoomCardProps> = memo(({ room, nights, onSelect }) => {
  const isSoldOut   = room.availabilityStatus === "SOLD_OUT";
  const highlighted = room.amenities.flatMap((g) => g.items.filter((a) => a.isHighlighted));

  return (
    <article
      className={[styles.root, isSoldOut ? styles["root--soldOut"] : null]
        .filter(Boolean)
        .join(" ")}
      aria-label={room.name}
    >
      {/* Gallery */}
      <RoomGallery
        photos={room.photos}
        roomName={room.name}
        className={styles.gallery}
      />

      {/* Content */}
      <div className={styles.content}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <h2 className={styles.name}>{room.name}</h2>
            <div className={styles.meta}>
              {/* Bed config */}
              <span>
                {room.bedConfiguration
                  .map((b) => `${b.count} ${b.type.toLowerCase().replace(/_/g, " ")}`)
                  .join(", ")}
              </span>
              <span aria-hidden="true">·</span>
              <span>{room.sizeSqm} m²</span>
              {room.maxOccupancy > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>Up to {room.maxOccupancy} guests</span>
                </>
              )}
              {room.view && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{room.view.charAt(0) + room.view.slice(1).toLowerCase().replace("_", " ")} view</span>
                </>
              )}
            </div>
          </div>

          {/* Availability badge */}
          <AvailabilityBadge
            status={room.availabilityStatus}
            availableUnits={room.availableUnits}
          />
        </div>

        {/* Description */}
        <p className={styles.description}>{room.description}</p>

        {/* Amenities */}
        <RoomAmenities amenities={highlighted} className={styles.amenities} />

        {/* Footer: price + CTA */}
        <div className={styles.footer}>
          <div className={styles.priceGroup}>
            <PriceDisplay
              amount={room.priceFrom}
              currency={room.currency}
              period="per-night"
              className={styles.price}
            />
            {nights > 0 && (
              <span className={styles.priceNote}>
                from · {nights} {nights === 1 ? "night" : "nights"}
              </span>
            )}
          </div>
          <SelectRoomButton
            onSelect={() => onSelect(room)}
            isSoldOut={isSoldOut}
            className={styles.cta}
          />
        </div>
      </div>
    </article>
  );
}) as FC<RoomCardProps>;

export default RoomCard;
