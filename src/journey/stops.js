/**
 * The journey: after a first look at Today, the thread leads a visitor
 * through the Album, one stop at a time, and back home to the ball of yarn.
 *
 * Each stop is a real address, so the browser's Back and Forward, a reload
 * and a copied link all land on the right stop. `target` lists where on the
 * page the thread leads, first match wins (later ones stand in while the
 * first is still loading or is not shown to this visitor).
 *
 * Stop 0 is Today before the journey starts; the visitor sees stops 1 to 7.
 */
export const JOURNEY_STOPS = [
  {
    id: 'start',
    path: '/',
    target: ['[data-trail-end]'],
    label: 'Today',
    title: 'Follow the thread',
    text: '',
  },
  {
    id: 'months',
    path: '/baby/book?view=months',
    target: ['#book-home-panel-months .book-year', '#book-home-panel-months', '.book-home__tabs'],
    label: 'Months',
    title: 'Every month gets its own page',
    text: 'Twelve months, each with its photos and a story. Tap a month to open it.',
  },
  {
    id: 'story',
    path: '/baby/book/stories?month=2&listen=1',
    target: ['.book-reader', '.book-month__story'],
    label: 'Stories',
    title: 'Each month becomes a bedtime story',
    text: 'Listen. The pages turn with the voice. Yours can be read in your own voice.',
  },
  {
    id: 'print',
    path: '/baby/book?view=print',
    target: ['#book-home-panel-print', '.book-home__tabs'],
    label: 'Print',
    title: 'Hold it as a printed album',
    text: 'When the year is done, the photos and stories go to the album studio to be printed.',
  },
  {
    id: 'flipbook',
    path: '/baby/book/book',
    target: ['.baby-book-album-frame', '.baby-book-album', '.baby-book-shell__inner--book'],
    label: 'Flipbook',
    title: 'Turn the pages',
    text: 'The whole year as an album you can flip through on any screen.',
  },
  {
    id: 'ideas',
    path: '/baby/book/ideas',
    target: ['.idea-studio__collections', '.idea-studio'],
    label: 'Special pages',
    title: 'Extra pages from your photos',
    text: 'An alphabet, a festival, a growth chart: pages made from the moments you keep.',
  },
  {
    id: 'family',
    path: '/baby/book/family',
    target: ['.family'],
    label: 'Family',
    title: 'Voices from family',
    text: 'Grandparents send voice messages, and you write a letter to open at 18.',
  },
  {
    id: 'home',
    path: '/',
    target: ['[data-trail-end]'],
    label: 'Today',
    title: 'Back where you started',
    text: 'The thread winds home. Today is where each week begins.',
  },
];

/** The stops a visitor counts: 1 to 7. */
export const JOURNEY_LENGTH = JOURNEY_STOPS.length - 1;
export const LAST_STOP = JOURNEY_STOPS.length - 1;

/** The Album's front page has two addresses. */
function samePath(a, b) {
  const tidy = (p) => {
    const bare = (p || '/').replace(/\/+$/, '') || '/';
    return bare === '/baby/book/home' ? '/baby/book' : bare;
  };
  return tidy(a) === tidy(b);
}

/** The parts of a stop's address that tell it apart (`view`, `month`). */
const KEYS = ['view', 'month'];

/**
 * Whether the address is that stop's.
 * @param {{ path: string }} stop
 * @param {string} pathname
 * @param {string} search  e.g. "?view=months"
 */
export function isAtStop(stop, pathname, search = '') {
  const [stopPath, stopQuery = ''] = stop.path.split('?');
  if (!samePath(stopPath, pathname)) return false;
  const want = new URLSearchParams(stopQuery);
  const have = new URLSearchParams(search);
  return KEYS.every((key) => !want.has(key) || want.get(key) === have.get(key));
}

/**
 * Which stop the visitor is on. The stop the journey remembers wins when the
 * address is its own (Today is both the start and the end); otherwise the
 * first stop whose address this is. Null when the visitor has wandered off
 * the thread.
 * @param {string} pathname
 * @param {string} search
 * @param {number} remembered
 * @returns {number|null}
 */
export function stopFromLocation(pathname, search, remembered) {
  const kept = JOURNEY_STOPS[remembered];
  if (kept && isAtStop(kept, pathname, search)) return remembered;
  for (let i = 1; i < LAST_STOP; i += 1) {
    if (isAtStop(JOURNEY_STOPS[i], pathname, search)) return i;
  }
  return null;
}

/** The stop's place in the count, "3 of 7". */
export function stopCount(index) {
  return `${index} of ${JOURNEY_LENGTH}`;
}
