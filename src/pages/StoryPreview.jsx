import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '../components/Icon';
import { supabase } from '../utils/supabaseClient';
import { ROUTES } from '../routes';
import { usePageMeta } from '../utils/pageMeta';
import { useStoryPlayer } from '../hooks/useStoryPlayer';
import { readStoryVoice } from '../utils/storyVoicePref';
import '../styles/baby-book.css';
import '../styles/baby-book-flow.css';

/**
 * A story someone was sent a link to: its title and every page, to read or
 * to listen to. Anyone with the link can open it; search engines are told
 * not to list it.
 */
function StoryPreview() {
  const { token } = useParams();
  const [story, setStory] = useState(null);
  const [loading, setLoading] = useState(true);

  usePageMeta({
    title: story?.title || 'A story',
    description: 'A bedtime story from a family’s Yarn Trails Album.',
    robots: 'noindex, nofollow',
  });

  useEffect(() => {
    let mounted = true;
    (async () => {
      const { data, error } = await supabase.rpc('get_story_by_preview_token', { p_token: token });
      if (mounted) {
        const row = Array.isArray(data) ? data[0] : data;
        setStory(error ? null : row || null);
        setLoading(false);
      }
    })();
    return () => { mounted = false; };
  }, [token]);

  const pages = useMemo(
    () => (Array.isArray(story?.pages) ? story.pages : []).filter((page) => page?.text),
    [story],
  );
  const texts = useMemo(() => pages.map((page) => page.text), [pages]);
  const [voice] = useState(() => {
    const picked = readStoryVoice();
    // A visitor has no recorded voice of their own here.
    return picked.kind === 'studio' ? picked : { kind: 'studio', id: 'warm' };
  });
  const player = useStoryPlayer({ texts, language: 'en', voice });
  const reading = player.status === 'playing' || player.status === 'loading';

  if (loading) return <p className="story-preview__loading">Opening the story…</p>;
  if (!story) {
    return (
      <div className="story-preview">
        <p>This story is no longer shared.</p>
        <Link to={ROUTES.home}>Go to Yarn Trails</Link>
      </div>
    );
  }

  return (
    <div className="story-preview book-scope page-body--with-mobile-nav">
      <article className="story-preview__sheet baby-book-glass">
        <p className="book-story__heading">A story from our album</p>
        <h1 className="story-preview__title">{story.title}</h1>
        <button type="button" className="baby-book-btn baby-book-btn--primary" onClick={player.toggle} disabled={!texts.length}>
          <Icon name={reading ? 'pause' : 'play'} size={18} weight="fill" />
          {reading ? 'Pause' : player.status === 'paused' ? 'Carry on' : player.status === 'ended' ? 'Listen again' : 'Listen'}
        </button>
        {player.notice && <p className="story-notice" role="status">{player.notice}</p>}
        <ol className="story-preview__pages">
          {pages.map((page, index) => (
            <li
              key={index}
              className={`baby-book-story-text${reading && player.page === index ? ' story-preview__page--reading' : ''}`}
            >
              {page.text}
            </li>
          ))}
        </ol>
      </article>
      <p className="story-preview__cta">
        Every month of a baby’s first year, with its photos and its story.
        <Link to={ROUTES.babyBook} className="baby-book-btn">Start your own album, free</Link>
      </p>
    </div>
  );
}

export default StoryPreview;
