import { trackEvent } from '../../utils/analytics';
import { ROUTES } from '../../routes';
import { SITE_URL } from '../../constants/brand';
import Icon from '../Icon';

/** `children` replaces the long label, for a compact row of actions. */
function ShareStoryButton({ story, isPlus, className = 'btn-ghost', icon = false, children = null }) {
  if (!story) return null;

  const previewUrl = `${SITE_URL}${ROUTES.storyPreview(story.preview_token || story.id)}`;

  const share = async () => {
    trackEvent('share_story', { is_plus: isPlus, story_id: story.id });
    const text = isPlus
      ? `A page from ${story.title} — made with Yarn Trails`
      : `A preview from ${story.title} — Yarn Trails AI baby book`;

    if (navigator.share) {
      try {
        await navigator.share({ title: story.title, text, url: previewUrl });
        return;
      } catch {
        /* fall through */
      }
    }
    await navigator.clipboard?.writeText?.(previewUrl);
    alert('Preview link copied to clipboard.');
  };

  return (
    <button
      type="button"
      className={className}
      onClick={share}
      title={isPlus ? 'Share this page' : 'Share a preview (watermarked)'}
    >
      {icon && <Icon name="share-network" size={20} />}
      {children || (isPlus ? 'Share this page' : 'Share preview (watermarked)')}
    </button>
  );
}

export default ShareStoryButton;
