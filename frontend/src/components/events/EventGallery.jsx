import { useEffect, useState } from 'react';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  ImageIcon,
} from '../common';

function EventGallery({
  title,
  photos = [],
  emptyText = 'No photos available for this event',
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const safePhotos = Array.isArray(photos) ? photos : [];
  const photosCount = safePhotos.length;

  useEffect(() => {
    if (photosCount <= 1) return undefined;

    const handleKeyDown = (e) => {
      if (e.key === 'ArrowLeft') {
        setActiveIndex((prev) => (prev === 0 ? photosCount - 1 : prev - 1));
      } else if (e.key === 'ArrowRight') {
        setActiveIndex((prev) => (prev === photosCount - 1 ? 0 : prev + 1));
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [photosCount]);

  const safeIndex = activeIndex < photosCount ? activeIndex : 0;
  const activePhoto = safePhotos[safeIndex];

  return (
    <>
      <div className="edm-hero detail-page-hero">
        {photosCount > 0 ? (
          <>
            <img
              src={activePhoto}
              alt=""
              aria-hidden="true"
              className="edm-hero__backdrop"
            />
            <img
              src={activePhoto}
              alt={`${title} photo ${safeIndex + 1}`}
              className="edm-hero__image"
            />
            <div className="edm-hero__scrim" />

            {photosCount > 1 ? (
              <>
                <button
                  type="button"
                  className="edm-nav edm-nav--prev"
                  onClick={() =>
                    setActiveIndex((prev) => (prev === 0 ? photosCount - 1 : prev - 1))
                  }
                  aria-label="Previous photo"
                >
                  <ChevronLeftIcon size={20} />
                </button>
                <button
                  type="button"
                  className="edm-nav edm-nav--next"
                  onClick={() =>
                    setActiveIndex((prev) => (prev === photosCount - 1 ? 0 : prev + 1))
                  }
                  aria-label="Next photo"
                >
                  <ChevronRightIcon size={20} />
                </button>
              </>
            ) : null}

            <div className="edm-hero__bar">
              {photosCount > 1 ? (
                <span className="edm-pill">
                  <ImageIcon size={13} />
                  <span>
                    {safeIndex + 1} / {photosCount}
                  </span>
                </span>
              ) : (
                <span />
              )}
              <a
                href={activePhoto}
                target="_blank"
                rel="noreferrer"
                className="edm-pill edm-pill--link"
              >
                <ExternalLinkIcon size={13} />
                <span>Open full size</span>
              </a>
            </div>
          </>
        ) : (
          <div className="edm-hero__empty">
            <span className="edm-hero__empty-icon">
              <ImageIcon size={28} />
            </span>
            <span>{emptyText}</span>
          </div>
        )}
      </div>

      {photosCount > 1 ? (
        <div className="edm-thumbs-wrap">
          <div className="edm-thumbs">
            {safePhotos.map((src, index) => (
              <button
                key={`${src}-${index}`}
                type="button"
                className={`edm-thumb ${index === safeIndex ? 'edm-thumb--active' : ''}`}
                onClick={() => setActiveIndex(index)}
                aria-label={`View photo ${index + 1}`}
              >
                <img src={src} alt={`Thumbnail ${index + 1}`} />
              </button>
            ))}
          </div>
        </div>
      ) : null}
    </>
  );
}

export default EventGallery;
