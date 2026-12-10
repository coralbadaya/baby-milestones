import { useState } from 'react';
import { getBookChapter } from '../../../data/bookChapters';
import { bookAge } from '../../../utils/bookProgress';
import { bookSampleFor, photoAlt } from '../../../utils/bookSamples';
import Carousel from '../../Carousel';
import AddPhotosButton from '../AddPhotosButton';

/**
 * The top of a month's page: its photos to swipe through, with the month's
 * name over them. This is the page's one heading.
 *
 * With no photo yet, a month the baby has reached shows the sample picture,
 * marked "Sample"; a month still ahead shows its number.
 */
function MonthCover({ month, currentMonth, photos = [], onUpload, onOpenPhoto }) {
  const [slide, setSlide] = useState(0);
  const chapter = getBookChapter(month);
  const age = bookAge(currentMonth);
  const isCurrent = age === month;
  const count = photos.length;
  const sample = count === 0 && age != null && month <= age ? bookSampleFor(month) : null;

  return (
    <header className="book-cover" data-cover-month={month}>
      <div className="book-cover__frame">
        {count > 0 ? (
          <Carousel
            // A new month, or a new first photo, starts again from the first slide.
            key={`${month}:${photos[0].id}`}
            label={`Month ${month} photos`}
            slideName="Photo"
            count="none"
            onChange={setSlide}
            className="book-cover__carousel"
          >
            {photos.map((photo, index) => (
              <button
                key={photo.id}
                type="button"
                className="book-cover__photo"
                onClick={() => onOpenPhoto?.(index)}
                aria-label={`Open photo ${index + 1} of ${count}: ${photoAlt(photo, month)}`}
              >
                <img
                  src={photo.data_url}
                  alt=""
                  loading={index === 0 ? 'eager' : 'lazy'}
                  fetchPriority={index === 0 ? 'high' : undefined}
                  decoding="async"
                  draggable="false"
                />
              </button>
            ))}
          </Carousel>
        ) : sample ? (
          <img
            className="book-cover__still"
            src={sample.cover}
            alt={`Sample picture: ${sample.alt}`}
            width="640"
            height="480"
            fetchPriority="high"
            decoding="async"
          />
        ) : (
          <span className="book-cover__numeral" aria-hidden="true">{month}</span>
        )}

        {/* Over the photo, in the flow of the frame: at large text sizes the frame grows with them. */}
        <div className="book-cover__top">
          {sample && <span className="book-chip">Sample</span>}
          {count > 1 && (
            <span className="book-chip" aria-hidden="true">
              {Math.min(slide, count - 1) + 1} / {count}
            </span>
          )}
          {count > 0 && (
            <AddPhotosButton onUpload={onUpload} label="Add" variant="chip" className="book-cover__add" />
          )}
        </div>

        <div className="book-cover__caption">
          <p className="book-cover__eyebrow">
            Month {month}{isCurrent ? ' · This month' : ''}
          </p>
          <h1 className="book-cover__title" tabIndex={-1}>{chapter.title}</h1>
          <p className="book-cover__quote">&ldquo;{chapter.caption}&rdquo;</p>
        </div>
      </div>
    </header>
  );
}

export default MonthCover;
