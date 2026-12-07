/**
 * Date hints for celebrations. Ranges are approximate.
 * A parent still confirms the occasion — a date never labels a faith on its own.
 * Rituals such as Annaprashan and Namkaran are not on a fixed calendar day.
 */

export const FESTIVAL_CALENDAR = [
  { id: 'pongal', name: 'Pongal', month: 1, dayRange: [14, 17], regions: ['IN'] },
  { id: 'holi', name: 'Holi', month: 3, dayRange: [1, 25], regions: ['IN'] },
  {
    id: 'eid-fitr',
    name: 'Eid-ul-Fitr',
    month: 4,
    dayRange: [1, 20],
    regions: ['global'],
    lunar: true,
  },
  {
    id: 'eid-adha',
    name: 'Eid-ul-Adha',
    month: 6,
    dayRange: [1, 20],
    regions: ['global'],
    lunar: true,
  },
  { id: 'raksha-bandhan', name: 'Raksha Bandhan', month: 8, dayRange: [1, 31], regions: ['IN'] },
  {
    id: 'onam',
    name: 'Onam',
    windows: [
      { month: 8, dayRange: [15, 31] },
      { month: 9, dayRange: [1, 15] },
    ],
    regions: ['IN'],
  },
  {
    id: 'navratri',
    name: 'Navratri',
    windows: [
      { month: 9, dayRange: [20, 30] },
      { month: 10, dayRange: [1, 14] },
    ],
    regions: ['IN'],
  },
  {
    id: 'diwali',
    name: 'Diwali',
    windows: [
      { month: 10, dayRange: [15, 31] },
      { month: 11, dayRange: [1, 15] },
    ],
    regions: ['IN'],
  },
  { id: 'thanksgiving', name: 'Thanksgiving', month: 11, dayRange: [22, 28], regions: ['US'] },
  { id: 'christmas', name: 'Christmas', month: 12, day: 25, regions: ['global'] },
];

/** Chosen by hand. These are not guessed from a photo date. */
export const FAMILY_RITUALS = [
  { id: 'annaprashan', name: 'Annaprashan', detail: 'First rice ceremony' },
  { id: 'namkaran', name: 'Namkaran', detail: 'Naming ceremony' },
];

const OCCASION_ORDER = [
  'holi',
  'raksha-bandhan',
  'navratri',
  'pongal',
  'onam',
  'eid-adha',
  'eid-fitr',
  'diwali',
  'christmas',
  'thanksgiving',
];

/** What Festival firsts offers, in the order a parent sees. */
export const BOOK_OCCASIONS = OCCASION_ORDER
  .map((id) => FESTIVAL_CALENDAR.find((fest) => fest.id === id))
  .filter(Boolean)
  .concat(FAMILY_RITUALS);

function windowsFor(fest) {
  if (fest.windows) return fest.windows;
  return [{ month: fest.month, day: fest.day, dayRange: fest.dayRange }];
}

function inWindow(window, month, day) {
  if (window.month !== month) return false;
  if (window.day != null) return window.day === day;
  if (window.dayRange) {
    const [start, end] = window.dayRange;
    return day >= start && day <= end;
  }
  return false;
}

function calendarParts(dateStr) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(dateStr));
  if (match) return { month: Number(match[2]), day: Number(match[3]) };
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return null;
  return { month: d.getMonth() + 1, day: d.getDate() };
}

export function detectFestivalFromDate(dateStr) {
  if (!dateStr) return null;
  const parts = calendarParts(dateStr);
  if (!parts) return null;
  const { month, day } = parts;

  for (const fest of FESTIVAL_CALENDAR) {
    if (windowsFor(fest).some((window) => inWindow(window, month, day))) return fest;
  }
  return null;
}

export function occasionLabel(occasion) {
  if (!occasion) return '';
  return occasion.detail ? `${occasion.name} (${occasion.detail})` : occasion.name;
}

export default FESTIVAL_CALENDAR;
