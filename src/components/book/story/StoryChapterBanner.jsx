import { getBookChapter } from '../../../data/bookChapters';
import Icon from '../../Icon';

function StoryChapterBanner({
  storyMonth = 6,
  currentMonth,
  onMonthChange,
}) {
  const chapter = getBookChapter(storyMonth);
  const isCurrent = currentMonth === storyMonth && storyMonth >= 1 && storyMonth <= 12;
  const title = isCurrent ? "This month's story" : `Month ${storyMonth}'s story`;

  return (
    <div className="baby-book-banner baby-book-glass baby-book-studio__section">
      <p className="baby-book-banner__title">{title}</p>
      <p className="baby-book-banner__chapter">
        Month {storyMonth} · {chapter.title}
      </p>
      <p className="baby-book-month-row__caption">&ldquo;{chapter.caption}&rdquo;</p>
      {onMonthChange && (
        <div className="baby-book-month-pager__nav baby-book-story-month-nav">
          <button
            type="button"
            className="baby-book-month-pager__btn"
            onClick={() => onMonthChange(storyMonth - 1)}
            disabled={storyMonth <= 1}
            aria-label="Previous month"
          >
            <Icon name="caret-left" size={22} />
            Previous
          </button>
          <p className="baby-book-month-pager__count">Month {storyMonth} of 12</p>
          <button
            type="button"
            className="baby-book-month-pager__btn"
            onClick={() => onMonthChange(storyMonth + 1)}
            disabled={storyMonth >= 12}
            aria-label="Next month"
          >
            Next
            <Icon name="caret-right" size={22} />
          </button>
        </div>
      )}
    </div>
  );
}

export default StoryChapterBanner;
