import { getBookChapter } from '../../../data/bookChapters';
import { babyFirstName } from '../../../utils/babyName';
import { monthSummary } from '../../../utils/bookProgress';
import { ROUTES } from '../../../routes';
import BirthDatePicker from '../../BirthDatePicker';
import Icon from '../../Icon';
import AddPhotosButton from '../AddPhotosButton';
import BookLink from '../BookLink';

/**
 * The one thing to do next in the book, with the page's main button. It asks
 * for the birth date first, here on the page; then photos for the month the
 * baby is in; then that month's story; then it offers the book to read.
 *
 * `picture` is the parent's own photo of the month, when there is one.
 *
 * @param {{
 *   step: { kind: 'birth-date' | 'photos' | 'story' | 'read', month?: number },
 *   state?: { photoCount: number, hasStory: boolean, isCurrent: boolean },
 *   picture?: { src: string } | null,
 *   babyName?: string,
 *   birthDate?: string,
 *   onBirthDate: (iso: string) => void,
 *   uploadPhoto?: (file: File) => Promise<unknown>,
 * }} props
 */
function BookNextStep({ step, state, picture = null, babyName, birthDate, onBirthDate, uploadPhoto }) {
  if (step.kind === 'birth-date') {
    const first = babyFirstName(babyName);
    const named = first && first !== 'Your little one' && first !== 'Your baby' ? first : '';
    return (
      <section className="book-next baby-book-glass" aria-labelledby="book-next-title">
        <div className="book-next__head">
          <span className="book-next__picture book-next__picture--icon" aria-hidden="true">
            <Icon name="calendar" size={24} />
          </span>
          <div className="book-next__copy">
            <h2 id="book-next-title" className="book-next__title">
              When was {named || 'your baby'} born?
            </h2>
            <p className="book-next__text">The album follows your baby month by month.</p>
          </div>
        </div>
        <BirthDatePicker
          value={birthDate || ''}
          onChange={onBirthDate}
          labelId="book-next-title"
          variant="cta"
          subjectName={named}
          placeholder="Choose the birth date"
        />
      </section>
    );
  }

  const { month } = step;
  const chapter = getBookChapter(month);
  const monthTo = ROUTES.babyBookStories(month);

  return (
    <section className="book-next baby-book-glass" aria-labelledby="book-next-title">
      {/* The whole row opens the month; the button below does the next thing. */}
      <BookLink to={monthTo} fromHome className="book-next__head book-next__head--link">
        <span className={`book-next__picture${picture ? '' : ' book-next__picture--number'}`} aria-hidden="true">
          {picture ? <img src={picture.src} alt="" decoding="async" /> : month}
        </span>
        <span className="book-next__copy">
          <span className="book-next__eyebrow">
            {state?.isCurrent ? `This month · Month ${month}` : `Month ${month}`}
          </span>
          <span id="book-next-title" className="book-next__title" role="heading" aria-level="2">{chapter.title}</span>
          <span className="book-next__text">{monthSummary(state)}</span>
        </span>
        <Icon name="caret-right" size={18} className="book-next__go" />
      </BookLink>

      {step.kind === 'photos' && (
        <AddPhotosButton onUpload={uploadPhoto} label={`Add photos for month ${month}`} />
      )}
      {step.kind === 'story' && (
        <BookLink to={monthTo} fromHome className="baby-book-btn baby-book-btn--primary">
          Make month {month}’s story yours
        </BookLink>
      )}
      {step.kind === 'read' && (
        <BookLink to={ROUTES.babyBookTab('book')} fromHome className="baby-book-btn baby-book-btn--primary">
          Flip through the album
        </BookLink>
      )}
    </section>
  );
}

export default BookNextStep;
