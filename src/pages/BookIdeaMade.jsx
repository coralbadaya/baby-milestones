import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getBookIdeaDefinition } from '../data/bookIdeasConfig';
import { cropFrameStyle, editAlphabetLetter } from '../utils/bookIdeaLayout';
import { ROUTES } from '../routes';
import { supabase } from '../utils/supabaseClient';
import { createSignedUrl } from '../utils/storageUrl';
import { usePageMeta } from '../utils/pageMeta';
import '../styles/baby-book.css';

function idsIn(layout) {
  const ids = new Set();
  for (const frame of layout?.frames || []) if (frame?.photoId) ids.add(frame.photoId);
  for (const row of layout?.letters || []) if (row?.photoId) ids.add(row.photoId);
  for (const point of layout?.points || []) if (point?.photoId) ids.add(point.photoId);
  for (const id of layout?.unmatched || []) if (id) ids.add(id);
  return [...ids];
}

async function srcForRow(row, bucket) {
  if (row?.data_url) return row.data_url;
  if (!row?.storage_path) return null;
  return createSignedUrl(supabase, bucket, row.storage_path);
}

function Frame({ frame, src }) {
  return (
    <figure className={`idea-made__frame${frame.center ? ' idea-made__frame--center' : ''}`}>
      <span className="idea-made__crop">
        {src ? <img src={src} alt="" style={cropFrameStyle(frame.crop)} /> : null}
      </span>
      {frame.label ? <figcaption>{frame.label}</figcaption> : null}
      {frame.note ? <p className="idea-made__note">{frame.note}</p> : null}
    </figure>
  );
}

function Growth({ points, unmatched, srcOf }) {
  const weights = points.filter((point) => point.weightKg != null);
  const max = Math.max(...weights.map((point) => point.weightKg), 1);
  const line = weights.map((point, index) => {
    const x = weights.length === 1 ? 50 : (index / (weights.length - 1)) * 100;
    const y = 100 - (point.weightKg / max) * 100;
    return `${x},${y}`;
  }).join(' ');

  return (
    <div className="idea-made__chart">
      {weights.length > 1 && (
        <svg viewBox="0 0 100 100" className="idea-made__plot" role="img" aria-label="Weight over time">
          <polyline points={line} fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
      )}
      <ul>
        {points.map((point) => (
          <li key={point.date}>
            <span>{point.date}</span>
            {point.weightKg != null && <span>{point.weightKg} kg</span>}
            {point.heightCm != null && <span>{point.heightCm} cm</span>}
            {point.photoId && srcOf(point.photoId) ? <img src={srcOf(point.photoId)} alt="" /> : null}
          </li>
        ))}
      </ul>
      {unmatched.length > 0 && (
        <div className="idea-made__grid">
          {unmatched.map((id) => (
            <Frame key={id} frame={{ photoId: id, crop: { x: 0, y: 0, w: 1, h: 1 }, label: '' }} src={srcOf(id)} />
          ))}
        </div>
      )}
    </div>
  );
}

function BookIdeaMade() {
  const { id } = useParams();
  const [row, setRow] = useState(null);
  const [layout, setLayout] = useState(null);
  const [srcs, setSrcs] = useState({});
  const [album, setAlbum] = useState([]);
  const [missing, setMissing] = useState(false);
  const [error, setError] = useState(null);
  const layoutRef = useRef(null);
  layoutRef.current = layout;

  const definition = getBookIdeaDefinition(layout?.conceptId);
  const title = layout?.title || definition?.title || 'Special page';

  usePageMeta({
    title: `${title} · Album`,
    description: 'A special page made from your photos.',
    robots: 'noindex, nofollow',
  });

  useEffect(() => {
    let mounted = true;
    (async () => {
      const { data, error: loadError } = await supabase
        .from('book_ideas')
        .select('id, layout, concept_id')
        .eq('id', id)
        .maybeSingle();
      if (!mounted) return;
      if (loadError || !data?.layout) {
        setMissing(true);
        return;
      }
      setRow(data);
      setLayout(data.layout);
    })();
    return () => { mounted = false; };
  }, [id]);

  useEffect(() => {
    if (!row?.layout) return undefined;
    let mounted = true;
    const ids = idsIn(row.layout);
    (async () => {
      const next = {};
      const albumIds = ids.filter((photoId) => !String(photoId).startsWith('moment-'));
      const momentIds = ids
        .filter((photoId) => String(photoId).startsWith('moment-'))
        .map((photoId) => photoId.slice('moment-'.length));
      if (albumIds.length) {
        const { data } = await supabase
          .from('album_photos')
          .select('id, data_url, storage_path')
          .in('id', albumIds);
        for (const photo of data || []) {
          next[photo.id] = await srcForRow(photo, 'album-photos');
        }
      }
      if (momentIds.length) {
        const { data } = await supabase
          .from('first_moments')
          .select('first_id, storage_path')
          .in('first_id', momentIds);
        for (const moment of data || []) {
          next[`moment-${moment.first_id}`] = await srcForRow(moment, 'first-moments');
        }
      }
      const { data: choices } = await supabase
        .from('album_photos')
        .select('id, caption, data_url, storage_path')
        .order('captured_at', { ascending: true })
        .limit(60);
      const options = [];
      for (const photo of choices || []) {
        options.push({ id: photo.id, label: photo.caption || 'Photo', src: await srcForRow(photo, 'album-photos') });
      }
      if (!mounted) return;
      setSrcs(next);
      setAlbum(options);
    })();
    return () => { mounted = false; };
  }, [row]);

  const srcOf = (photoId) => srcs[photoId] || album.find((photo) => photo.id === photoId)?.src || '';

  const saveLayout = async (next) => {
    layoutRef.current = next;
    setLayout(next);
    const { error: saveError } = await supabase
      .from('book_ideas')
      .update({ layout: next, updated_at: new Date().toISOString() })
      .eq('id', row.id);
    if (saveError) setError(saveError.message);
  };

  if (missing) {
    return (
      <div className="idea-made">
        <p>This page could not be opened.</p>
        <Link to={ROUTES.babyBookTab('ideas')}>Back to special pages</Link>
      </div>
    );
  }

  if (!layout) return <p className="idea-made__loading">Opening the page…</p>;

  return (
    <article className="idea-made">
      <Link to={ROUTES.babyBookTab('ideas')} className="baby-book-back">Back to special pages</Link>
      <h1>{title}</h1>
      {error && <p className="idea-made__note" role="alert">{error}</p>}

      {layout.layout === 'chart' && (
        <Growth points={layout.points || []} unmatched={layout.unmatched || []} srcOf={srcOf} />
      )}

      {layout.layout === 'alphabet' && (
        <ol className="idea-made__letters">
          {(layout.letters || []).map((item) => (
            <li key={item.letter}>
              <span className="idea-made__glyph">{item.letter}</span>
              {item.photoId && srcOf(item.photoId) ? <img src={srcOf(item.photoId)} alt="" /> : null}
              <input
                aria-label={`Caption for ${item.letter}`}
                value={item.caption || ''}
                onChange={(event) => {
                  const next = editAlphabetLetter(layoutRef.current, {
                    letter: item.letter,
                    caption: event.target.value,
                  });
                  layoutRef.current = next;
                  setLayout(next);
                }}
                onBlur={(event) => {
                  saveLayout(editAlphabetLetter(layoutRef.current, {
                    letter: item.letter,
                    caption: event.target.value,
                  }));
                }}
              />
              <select
                aria-label={`Photo for ${item.letter}`}
                value={item.photoId || ''}
                onChange={(event) => {
                  saveLayout(editAlphabetLetter(layoutRef.current, {
                    letter: item.letter,
                    photoId: event.target.value,
                  }));
                }}
              >
                <option value="">No photo</option>
                {album.map((photo) => (
                  <option key={photo.id} value={photo.id}>{photo.label}</option>
                ))}
              </select>
            </li>
          ))}
        </ol>
      )}

      {layout.layout !== 'chart' && layout.layout !== 'alphabet' && (
        <div className={`idea-made__grid idea-made__grid--${layout.layout}`}>
          {(layout.frames || []).map((frame, index) => (
            <Frame key={`${frame.photoId}-${index}`} frame={frame} src={srcOf(frame.photoId)} />
          ))}
        </div>
      )}
    </article>
  );
}

export default BookIdeaMade;
