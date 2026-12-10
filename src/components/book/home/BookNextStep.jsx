import { Link } from 'react-router-dom';
import { getBookChapter } from '../../../data/bookChapters';
import { babyFirstName } from '../../../utils/babyName';
import { monthSummary } from '../../../utils/bookProgress';
import { ROUTES } from '../../../routes';
import BirthDatePicker from '../../BirthDatePicker';
import Icon from '../../Icon';
import AddPhotosButton from '../AddPhotosButton';

/**
 * The one thing to do next in the book. It asks for the birth date first, here
 * on the page; then photos for the month the baby is in; then that month's
 * story; then it offers the book to read.
 *
 * @param {{
 *   step: { kind: 'birth-date' | 'photos' | 'story' | 'read', month?: number },
 *   state?: { photoCount: number, hasStory: boolean, isCurrent: boolean },
 *   babyName?: string,
 *   birthDate?: string,
 *   onBirthDate: (iso: string) => void,
 *   uploadPhoto?: (file: File) => Promise<unknown>,
 *   onOpenMonth: (month: number) => void,
 * }} props
 */
function BookNextStep({ step, state, babyName, birthDate, onBirthDate, uploadPhoto, onOpenMonth }) {
  if (step.kind === 'birth-date') {
    const first = babyFirstName(babyName);
    const named = first && first !== 'Your little one' && first !== 'Your baby' ? first : '';
    return (
      <section className="baby-book-next baby-book-glass" aria-labelledby="book-next-title">
        <div className="baby-book-next__head">
          <span className="baby-book-tile baby-book-tile--gold" aria-hidden="true">
            <Icon name="calendar" size={22} />
          </span>
          <div className="baby-book-next__copy">
            <h2 id="book-next-title" className="baby-book-next__title">
              When was {named || 'your baby'} born?
            </h2>
            <p className="baby-book-next__text">
              The book follows your baby month by month, so it starts here.
            </p>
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
  const monthLink = (
    <Link to={ROUTES.babyBookStories(month)} className="baby-book-next__link">
      Open month {month}
      <Icon name="caret-right" size={14} />
    </Link>
  );

  return (
    <section className="baby-book-next baby-book-glass" aria-labelledby="book-next-title">
      <div className="baby-book-next__copy">
        <p className="baby-book-next__eyebrow">
          {state?.isCurrent ? `This month · Month ${month}` : `Month ${month}`}
        </p>
        <h2 id="book-next-title" className="baby-book-next__title">{chapter.title}</h2>
        <p className="baby-book-next__text">{monthSummary(state)}</p>
      </div>

      {step.kind === 'photos' && (
        <>
          <AddPhotosButton onUpload={uploadPhoto} label={`Add photos for month ${month}`} />
          {monthLink}
        </>
      )}

      {step.kind === 'story' && (
        <>
          <button
            type="button"
            className="baby-book-btn baby-book-btn--primary"
            onClick={() => onOpenMonth(month)}
          >
            Write month {month}’s story
          </button>
          <AddPhotosButton onUpload={uploadPhoto} label="Add more photos" variant="ghost" />
        </>
      )}

      {step.kind === 'read' && (
        <>
          <Link to={ROUTES.babyBookTab('book')} className="baby-book-btn baby-book-btn--primary">
            Flip through the book
          </Link>
          {monthLink}
        </>
      )}
    </section>
  );
}

export default BookNextStep;
