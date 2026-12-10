import { Link } from 'react-router-dom';
import { useEntitlements } from '../../../hooks/useEntitlements';
import { getBookIdeaDefinition } from '../../../data/bookIdeasConfig';
import { ideaPhotoLabel } from '../../../utils/ideaPhotoLabel';
import { ROUTES } from '../../../routes';
import Icon from '../../Icon';

/** An icon and a hue for each special page, in place of a letter on a card. */
const IDEA_LOOKS = {
  sameSpotSeries: { icon: 'image', tone: 'sky' },
  growthChart: { icon: 'chart-bar', tone: 'mint' },
  festivalFirsts: { icon: 'party', tone: 'gold' },
  littleHandsFeet: { icon: 'raised-hand', tone: 'rose' },
  firstTastes: { icon: 'plate', tone: 'coral' },
  alphabetOfYou: { icon: 'book-open', tone: 'lilac' },
  thenAndNow: { icon: 'users', tone: 'sky' },
  familyConstellation: { icon: 'star', tone: 'gold' },
  sleepGallery: { icon: 'crescent-moon', tone: 'lilac' },
  letterAt18: { icon: 'envelope', tone: 'rose' },
};

/** "Makes a page of just hands and feet." reads as "A page of just hands and feet." in a list of pages. */
function ideaLine(makes) {
  const text = String(makes || '').trim().replace(/^Makes\s+/i, '');
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : '';
}

/**
 * One special page as a row: what it is, in one line, and what it needs.
 * The whole row opens it.
 */
function IdeaCard({ idea, albumCount = 0, onOpen, generating = false }) {
  const { isPlus } = useEntitlements();
  const definition = getBookIdeaDefinition(idea.id) || {};
  const look = IDEA_LOOKS[idea.id] || { icon: 'sparkles', tone: 'lilac' };
  const needs = ideaPhotoLabel({
    creationType: definition.creationType,
    albumCount,
    min: definition.suggestedPhotoCount?.min,
  });
  const line = ideaLine(definition.makes) || definition.emotionalDescription || idea.description;
  const plusRequired = idea.id !== 'letterAt18' && !isPlus;
  const working = generating === idea.id;

  const body = (
    <>
      <span className={`baby-book-tile baby-book-tile--${look.tone}`} aria-hidden="true">
        <Icon name={look.icon} size={22} />
      </span>
      <span className="idea-row__copy">
        <span className="idea-row__title">
          {idea.title}
          {plusRequired && <span className="baby-book-plus-tag">Plus</span>}
          {idea.autoDetected && <span className="idea-row__badge">Suggested</span>}
          {idea.savedStatus && <span className="idea-row__badge idea-row__badge--saved">{idea.savedStatus}</span>}
        </span>
        <span className="idea-row__line">{line}</span>
        <span className="idea-row__needs">{working ? 'Working…' : needs}</span>
      </span>
      <Icon name={plusRequired ? 'lock' : 'caret-right'} size={18} className="idea-row__go" />
    </>
  );

  if (plusRequired) {
    return (
      <Link
        to={ROUTES.premium}
        className="idea-row baby-book-glass idea-row--locked"
        aria-label={`${idea.title}. On Plus. Upgrade`}
      >
        {body}
      </Link>
    );
  }

  return (
    <button
      type="button"
      className="idea-row baby-book-glass"
      onClick={() => onOpen?.(idea)}
      disabled={working}
      aria-label={`${idea.title}. ${line} ${needs}`}
    >
      {body}
    </button>
  );
}

export default IdeaCard;
