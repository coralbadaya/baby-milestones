import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BOOK_CHAPTERS } from '../../../data/bookChapters';
import { ALBUM_NAME } from '../../../constants/brand';
import { ROUTES } from '../../../routes';
import { monthPhotos } from '../../../utils/bookSamples';
import { supabase } from '../../../utils/supabaseClient';
import { createSignedUrl } from '../../../utils/storageUrl';
import {
  buildHandoffPayload,
  createLullabookHandoff,
  handoffSummary,
  listLullabookBooks,
  lullabookBookUrl,
  lullabookThumbPath,
  makePhotoUrl,
  removeLullabookBook,
} from '../../../utils/lullabookHandoff';
import Icon from '../../Icon';

/**
 * The Print tab: what Lullabook will receive, and the button that sends it.
 * Lullabook is the book studio at book.yarntrails.com. The months arrive
 * there as pages, with the parent's photos and stories already in place.
 */
function LullabookPanel({ user, authLoading, babyName, birthDate, babyProfileId, photos, stories, drafts, onAddPhotos }) {
  const location = useLocation();
  const [includeSamples, setIncludeSamples] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);
  // Books already in Lullabook. Opening one does not pack a new copy.
  const [books, setBooks] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [previewUrls, setPreviewUrls] = useState({});
  const [deletingId, setDeletingId] = useState(null);
  // A photo that will not load shows the picture icon instead of a broken image.
  const [broken, setBroken] = useState(() => new Set());

  const summary = useMemo(
    () => handoffSummary({ photos, stories, drafts, includeSamples }),
    [photos, stories, drafts, includeSamples],
  );
  const monthsWithPhotos = useMemo(
    () => BOOK_CHAPTERS.filter(({ month }) => monthPhotos(photos, month).length > 0).length,
    [photos],
  );
  const signedOut = !authLoading && !user;
  const empty = summary.photos === 0 && summary.ownStories === 0;

  useEffect(() => {
    if (authLoading || !user?.id) {
      setBooks([]);
      return undefined;
    }
    let live = true;
    listLullabookBooks(supabase).then((rows) => {
      if (live) setBooks(rows);
    }).catch(() => {
      if (live) setBooks([]);
    });
    return () => {
      live = false;
    };
  }, [authLoading, user?.id]);

  useEffect(() => {
    if (!books.length) {
      setSelectedId(null);
      return;
    }
    if (!books.some((book) => book.id === selectedId)) setSelectedId(books[0].id);
  }, [books, selectedId]);

  useEffect(() => {
    if (!user?.id || !books.length) {
      setPreviewUrls({});
      return undefined;
    }
    const paths = [];
    const owners = [];
    for (const book of books) {
      for (const preview of book.previews) {
        paths.push(lullabookThumbPath(user.id, book.id, preview));
        owners.push(book.id);
      }
    }
    if (!paths.length) {
      setPreviewUrls({});
      return undefined;
    }
    let live = true;
    supabase.storage.from('lullabook').createSignedUrls(paths, 60 * 60).then(({ data, error }) => {
      if (!live || error || !Array.isArray(data)) return;
      const next = {};
      data.forEach((row, index) => {
        if (!row?.signedUrl) return;
        const id = owners[index];
        next[id] = next[id] || [];
        next[id].push(row.signedUrl);
      });
      setPreviewUrls(next);
    }).catch(() => {
      if (live) setPreviewUrls({});
    });
    return () => {
      live = false;
    };
  }, [books, user?.id]);

  const selected = books.find((book) => book.id === selectedId) || null;
  const albumThumbs = selected ? (previewUrls[selected.id] || []) : [];
  const fan = albumThumbs.length ? albumThumbs.map((src) => ({ src })) : summary.thumbs;

  const removeBook = async (book) => {
    if (!window.confirm(`Delete “${book.title}”? This removes it from the album studio.`)) return;
    setDeletingId(book.id);
    setError(null);
    const result = await removeLullabookBook(supabase, book);
    setDeletingId(null);
    if (!result.ok) {
      setError('That album could not be deleted. Please try again.');
      return;
    }
    setBooks((current) => current.filter((row) => row.id !== book.id));
  };

  const send = async () => {
    setSending(true);
    setError(null);
    try {
      const payload = await buildHandoffPayload({
        babyName,
        birthDate,
        photos,
        stories,
        drafts,
        includeSamples,
        photoUrl: makePhotoUrl(supabase, createSignedUrl),
      });
      const result = await createLullabookHandoff({ supabase, userId: user?.id, babyProfileId, payload });
      if (!result.ok) {
        setError(result.error);
        setSending(false);
        return;
      }
      window.location.assign(result.url);
    } catch {
      setError('Your album could not be packed for the album studio. Please try again.');
      setSending(false);
    }
  };

  const stats = [
    { n: summary.months, label: summary.months === 1 ? 'month' : 'months' },
    { n: summary.photos, label: summary.photos === 1 ? 'photo' : 'photos' },
    { n: summary.ownStories + summary.sampleStories, label: 'stories' },
  ];

  return (
    <section className="book-print" aria-labelledby="book-print-title">
      <div className="book-print__hero baby-book-glass">
        <div className="book-print__fan" aria-hidden="true">
          {[0, 1, 2].map((i) => {
            const thumb = fan[i];
            return (
              <span key={i} className={`book-print__page book-print__page--${i}`}>
                {thumb && !broken.has(thumb.src) ? (
                  <img
                    src={thumb.src}
                    alt=""
                    decoding="async"
                    loading="lazy"
                    onError={() => setBroken((prev) => new Set(prev).add(thumb.src))}
                  />
                ) : <Icon name="image" size={22} />}
              </span>
            );
          })}
        </div>
        {selected && albumThumbs.length > 0 && (
          <p className="book-print__preview-label">{selected.title}</p>
        )}
        <p className="book-print__brand">{ALBUM_NAME}</p>
        <h2 id="book-print-title" className="book-print__title">Turn this year into a printed album</h2>
        <p className="book-print__text">
          Our album studio is at book.yarntrails.com. Your months arrive as pages, with your photos and stories
          already in place. Pick a design, change anything, then print or download it.
        </p>

        {/* An album with nothing in it has no numbers worth showing: say what to do first. */}
        {empty ? (
          <p className="book-print__ask book-print__ask--first">
            Nothing in the album yet. Add a few photos first, then send the year here.
            {onAddPhotos && (
              <button type="button" onClick={onAddPhotos}>Add photos</button>
            )}
          </p>
        ) : (
          <ul className="book-print__stats" aria-label="What will be sent">
            {stats.map((stat) => (
              <li key={stat.label}>
                <strong>{stat.n}</strong>
                <span>{stat.label}</span>
              </li>
            ))}
          </ul>
        )}

        {!empty && monthsWithPhotos < 12 && (
          <p className="book-print__ask">
            Photos for {monthsWithPhotos} of 12 months. You can send the year as it is.
            {onAddPhotos && (
              <button type="button" onClick={onAddPhotos}>Add photos</button>
            )}
          </p>
        )}

        <label className="baby-book-toggle book-print__toggle">
          <input
            type="checkbox"
            checked={includeSamples}
            onChange={(event) => setIncludeSamples(event.target.checked)}
          />
          <span>
            <strong>Fill empty months with their sample stories</strong>
            <span className="book-choice__caption">
              {summary.ownStories} in your words. Sample photos are never sent.
            </span>
          </span>
        </label>

        {books.length > 0 && (
          <div className="book-print__books">
            <p className="book-print__books-label">Your albums</p>
            <ul>
              {books.map((book) => {
                const thumb = previewUrls[book.id]?.[0];
                const chosen = book.id === selected?.id;
                return (
                  <li key={book.id} className="book-print__book-row">
                    <button
                      type="button"
                      className={`book-print__book${chosen ? ' is-selected' : ''}`}
                      aria-pressed={chosen}
                      onClick={() => setSelectedId(book.id)}
                    >
                      <span className="book-print__thumb">
                        {thumb && !broken.has(thumb) ? (
                          <img src={thumb} alt="" onError={() => setBroken((prev) => new Set(prev).add(thumb))} />
                        ) : <Icon name="image" size={16} />}
                      </span>
                      <span className="book-print__book-title">{book.title}</span>
                    </button>
                    <a className="book-print__open" href={lullabookBookUrl(book.id)}>Open</a>
                    <button
                      type="button"
                      className="book-print__delete"
                      onClick={() => removeBook(book)}
                      disabled={deletingId === book.id}
                    >
                      Delete
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}

        {error && <p className="baby-book-studio__error" role="alert">{error}</p>}

        {signedOut ? (
          <Link
            to={ROUTES.login}
            state={{ from: `${location.pathname}${location.search}` }}
            className="baby-book-btn baby-book-btn--primary book-print__go"
          >
            <Icon name="lock" size={18} />
            Sign in to send your album
          </Link>
        ) : (
          <button
            type="button"
            className="baby-book-btn baby-book-btn--primary book-print__go"
            onClick={send}
            disabled={sending || authLoading}
            aria-busy={sending}
          >
            <Icon name="paper-plane" size={18} />
            {sending ? 'Packing your album…' : books.length ? 'Create a new album' : 'Open in the album studio'}
          </button>
        )}

        <p className="book-print__note">
          {empty
            ? 'Add a few photos first for the best album. You can send it again whenever you like.'
            : 'Sent with a private link that works once and expires in 30 minutes. Send it again whenever you add more.'}
        </p>
      </div>
    </section>
  );
}

export default LullabookPanel;
