import { Link } from 'react-router-dom';
import { useEntitlements } from '../../../hooks/useEntitlements';
import { getBookIdeaDefinition } from '../../../data/bookIdeasConfig';
import { ideaLine, ideaPreview, ideaShortfall } from '../../../utils/ideaPreview';
import { ROUTES } from '../../../routes';
import IdeaPreview from './IdeaPreview';

/**
 * One special page as a card: a small drawing of the page it makes, its name,
 * and one line. A count shows only when photos are missing. The whole card
 * opens it.
 */
function IdeaCard({ idea, photos = [], onOpen, generating = false }) {
  const { isPlus } = useEntitlements();
  const definition = getBookIdeaDefinition(idea.id) || {};
  const preview = ideaPreview(idea.id, photos);
  const short = ideaShortfall({
    creationType: definition.creationType,
    albumCount: photos.length,
    min: definition.suggestedPhotoCount?.min,
  });
  const line = ideaLine(definition.makes) || definition.emotionalDescription || idea.description;
  const plusRequired = idea.id !== 'letterAt18' && !isPlus;
  const working = generating === idea.id;
  const status = working ? 'Making the page…' : idea.savedStatus || '';

  const body = (
    <>
      <IdeaPreview {...preview} />
      <span className="idea-card__copy">
        <span className="idea-card__title">
          {idea.title}
          {plusRequired && <span className="baby-book-plus-tag">Plus</span>}
        </span>
        <span className="idea-card__line">{line}</span>
        {(status || short || idea.autoDetected) && (
          <span className="idea-card__meta">
            {status && <span className="idea-card__badge idea-card__badge--saved">{status}</span>}
            {!status && idea.autoDetected && <span className="idea-card__badge">Suggested for you</span>}
            {!status && short && <span className="idea-card__needs">{short}</span>}
          </span>
        )}
      </span>
    </>
  );
  const spoken = [idea.title, line, short, preview.sample ? 'Shown with sample pictures' : '']
    .filter(Boolean).join('. ');

  if (plusRequired) {
    return (
      <Link to={ROUTES.premium} className="idea-card idea-card--locked" aria-label={`${idea.title}. On Plus. Upgrade`}>
        {body}
      </Link>
    );
  }

  return (
    <button type="button" className="idea-card" onClick={() => onOpen?.(idea)} disabled={working} aria-label={spoken}>
      {body}
    </button>
  );
}

export default IdeaCard;
