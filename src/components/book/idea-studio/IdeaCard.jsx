import { Link } from 'react-router-dom';
import { useEntitlements } from '../../../hooks/useEntitlements';
import { getBookIdeaDefinition } from '../../../data/bookIdeasConfig';
import { ideaPhotoLabel } from '../../../utils/ideaPhotoLabel';
import { ROUTES } from '../../../routes';
import Icon from '../../Icon';

function IdeaPreviewArt({ idea, definition }) {
  const previewClass = definition?.previewClass || 'idea-preview--default';
  const initial = (idea.title || 'Book')[0];

  return (
    <div className={`idea-card__visual ${previewClass}`} aria-hidden="true">
      <span className="idea-card__visual-page idea-card__visual-page--back" />
      <span className="idea-card__visual-page idea-card__visual-page--front">
        <span className="idea-card__visual-initial">{initial}</span>
      </span>
    </div>
  );
}

function IdeaCard({
  idea,
  albumCount = 0,
  onPrimaryAction,
  onCta,
  generating = false,
  compact = false,
}) {
  const { isPlus } = useEntitlements();
  const definition = getBookIdeaDefinition(idea.id) || {};
  const photoLabel = ideaPhotoLabel({
    creationType: definition.creationType,
    albumCount,
    min: definition.suggestedPhotoCount?.min,
  });

  const cta = definition.cta || 'Open';
  const plusRequired = idea.id !== 'letterAt18' && !isPlus;

  const open = () => {
    if (plusRequired) return;
    onPrimaryAction?.(idea);
    onCta?.(idea);
  };

  const body = (
    <div className={`idea-card baby-book-glass${compact ? ' idea-card--compact' : ''}${plusRequired ? ' idea-card--locked' : ''}`}>
      <IdeaPreviewArt idea={idea} definition={definition} />
      <div className="idea-card__body">
        <div className="idea-card__meta">
          <span className="idea-card__category">{definition.category || idea.tagLine}</span>
          {plusRequired && <span className="baby-book-plus-tag">Plus</span>}
          {idea.autoDetected && (
            <span className="idea-card__badge">Suggested</span>
          )}
          {idea.savedStatus && (
            <span className="idea-card__badge idea-card__badge--saved">{idea.savedStatus}</span>
          )}
        </div>
        <h3 className="idea-card__title">{idea.title}</h3>
        {definition.makes && <p className="idea-card__desc">{definition.makes}</p>}
        <p className="idea-card__desc">{definition.emotionalDescription || idea.description}</p>

        {definition.aiCapabilities?.length > 0 && (
          <ul className="idea-card__ai">
            {definition.aiCapabilities.slice(0, 3).map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        )}

        <p className="idea-card__requirements">{photoLabel}</p>

        {plusRequired ? (
          <Link to={ROUTES.premium} className="idea-card__cta idea-card__cta--locked baby-book-btn">
            <Icon name="lock" size={18} />
            AI layouts on Plus · Upgrade
          </Link>
        ) : (
          <span className="idea-card__cta baby-book-btn baby-book-btn--primary" role="presentation">
            {generating === idea.id ? 'Working…' : cta}
          </span>
        )}
      </div>
    </div>
  );

  if (plusRequired) return body;

  return (
    <button
      type="button"
      className="idea-card-hit"
      onClick={open}
      disabled={generating === idea.id}
      aria-label={`${idea.title} — ${cta}`}
    >
      {body}
    </button>
  );
}

export default IdeaCard;