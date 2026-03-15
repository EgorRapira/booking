/**
 * RoomGallery
 *
 * Displays room photos: a primary hero image with up to 2 thumbnail slots
 * alongside it. Clicking any photo fires onPhotoClick(index) so the parent
 * can open a lightbox.
 * Covers: FR-016 (room photo display)
 */
import type { FC } from "react";
import type { RoomPhoto } from "../../types";
import styles from "./RoomGallery.module.scss";

export interface RoomGalleryProps {
  photos: RoomPhoto[];
  /** Alt text prefix for gallery images (room name) */
  roomName: string;
  /** Called with the clicked photo index; use to open lightbox */
  onPhotoClick?: (index: number) => void;
  className?: string;
}

const RoomGallery: FC<RoomGalleryProps> = ({
  photos,
  roomName,
  onPhotoClick,
  className,
}) => {
  if (photos.length === 0) return null;

  const primary = photos.find((p) => p.isPrimary) ?? photos[0];
  const primaryIndex = photos.indexOf(primary);
  // Show up to 2 thumbnails (the non-primary ones)
  const thumbnails = photos
    .filter((p) => p !== primary)
    .slice(0, 2);

  const handleClick = (index: number) => {
    onPhotoClick?.(index);
  };

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      handleClick(index);
    }
  };

  return (
    <div
      className={[styles.root, className].filter(Boolean).join(" ")}
      role="region"
      aria-label={`${roomName} photo gallery`}
    >
      {/* Hero */}
      <div
        className={styles.hero}
        role={onPhotoClick ? "button" : undefined}
        tabIndex={onPhotoClick ? 0 : undefined}
        aria-label={onPhotoClick ? `View ${primary.altText}` : undefined}
        onClick={onPhotoClick ? () => handleClick(primaryIndex) : undefined}
        onKeyDown={onPhotoClick ? (e) => handleKeyDown(e, primaryIndex) : undefined}
      >
        <img
          src={primary.url}
          alt={primary.altText}
          className={styles.heroImg}
          loading="lazy"
          width={640}
          height={360}
        />
        {photos.length > 3 && (
          <span className={styles.moreCount} aria-hidden="true">
            +{photos.length - 3} photos
          </span>
        )}
      </div>

      {/* Thumbnails */}
      {thumbnails.length > 0 && (
        <div className={styles.thumbs}>
          {thumbnails.map((photo, i) => {
            const originalIndex = photos.indexOf(photo);
            return (
              <div
                key={photo.id}
                className={styles.thumb}
                role={onPhotoClick ? "button" : undefined}
                tabIndex={onPhotoClick ? 0 : undefined}
                aria-label={onPhotoClick ? `View ${photo.altText}` : undefined}
                onClick={onPhotoClick ? () => handleClick(originalIndex) : undefined}
                onKeyDown={
                  onPhotoClick
                    ? (e) => handleKeyDown(e, originalIndex)
                    : undefined
                }
              >
                <img
                  src={photo.url}
                  alt={photo.altText}
                  className={styles.thumbImg}
                  loading="lazy"
                  width={200}
                  height={120}
                />
                {/* Last thumbnail: show "+N more" overlay if photos > 3 */}
                {i === 1 && photos.length > 3 && (
                  <div className={styles.thumbOverlay} aria-hidden="true">
                    +{photos.length - 3}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default RoomGallery;
