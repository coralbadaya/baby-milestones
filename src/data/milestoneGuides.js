/**
 * Milestone-month SEO guides (months 1, 2 and 4–12; month 3 is hand-written in guidesBase.js).
 * Merged into guides.js — slug pattern: `{n}-month-old-milestones`.
 * The words live in milestoneMonthsEarly.js (1–6) and milestoneMonthsLate.js (7–12);
 * every month follows the shape of the 3-month guide.
 */

import EARLY_MONTHS from './milestoneMonthsEarly.js';
import LATE_MONTHS from './milestoneMonthsLate.js';

/**
 * @typedef {{ paragraphs: string[], list: string[] }} MonthSection
 * @typedef {{
 *   description: string,
 *   intro: string,
 *   motor: MonthSection,
 *   social: MonthSection,
 *   communication: MonthSection,
 *   sleep: string[],
 *   feeding: string[],
 *   visits: string[],
 *   play: MonthSection,
 *   safety: string[],
 *   doctor: string,
 * }} MonthCopy
 */

/** @type {Record<number, MonthCopy>} */
const MONTHS = { ...EARLY_MONTHS, ...LATE_MONTHS };

export const MILESTONE_GUIDE_MONTHS = Object.keys(MONTHS)
  .map(Number)
  .sort((a, b) => a - b);

const UPDATED = '2026-12-17';

const SEEK_CARE_NOW =
  'Seek care the same day for breathing difficulty, a colour change that worries you, a fever in a young infant as your clinic has defined it, fewer wet nappies, or a baby who is unusually floppy, inconsolable, or hard to wake. For any emergency, call your local emergency number. Yarn Trails is educational only.';

const SOURCES_NOTE =
  'Milestone windows on Yarn Trails are written from recognized authorities such as the **WHO**, **CDC**, **AAP**, and **IAP** — and from how those bodies describe ranges, not races. The month lists follow the CDC and AAP “Learn the Signs. Act Early.” checklists, which describe what most babies (about three in four) do by that age. Vaccine notes follow the **IAP** and government **UIP** schedules for India; your pediatrician applies them to your child. See our Sources & citations page for the publications we reference, and the medical disclaimer for the limits of this guide.';

const STORY_NOTE =
  'Yarn Trails Basic lets you track milestones free forever — then turn photos into an AI-illustrated page in their flip-book. One full story is included to taste the magic.';

/** @param {number} month */
function monthsLabel(month) {
  return month === 1 ? '1 month' : `${month} months`;
}

/** @param {number} month */
function milestoneRelatedSlugs(month) {
  const slugs = [];
  if (month === 1) slugs.push('newborn-dos-and-donts');
  else slugs.push(`${month - 1}-month-old-milestones`);
  if (month < 12) slugs.push(`${month + 1}-month-old-milestones`);
  slugs.push('baby-monthly-milestones');
  return slugs;
}

/** @param {...(string | string[] | undefined)} parts */
function countWords(...parts) {
  return parts
    .flat()
    .filter(Boolean)
    .join(' ')
    .split(/\s+/)
    .filter(Boolean).length;
}

/** @param {number} month */
export function buildMilestoneGuide(month) {
  const copy = MONTHS[month];
  if (!copy) return null;
  const label = monthsLabel(month);

  const body = [
    { heading: 'Physical & motor', paragraphs: copy.motor.paragraphs, list: copy.motor.list },
    { heading: 'Social & emotional', paragraphs: copy.social.paragraphs, list: copy.social.list },
    {
      heading: month >= 7 ? 'Communication & thinking' : 'Communication & senses',
      paragraphs: copy.communication.paragraphs,
      list: copy.communication.list,
    },
    { heading: `Sleep at ${label}`, paragraphs: copy.sleep },
    { heading: `Feeding at ${label}`, paragraphs: copy.feeding },
    { heading: `Well-baby visits and vaccines around ${label}`, paragraphs: copy.visits },
    {
      heading: `Play ideas for ${month}-month-olds`,
      paragraphs: [
        ...copy.play.paragraphs,
        `Open Month ${month} in My Baby for DIY activities matched to this stage.`,
      ],
      list: copy.play.list,
    },
    { heading: 'Safety this month', paragraphs: copy.safety },
    { heading: 'Turn this month into a story', paragraphs: [STORY_NOTE] },
    { heading: 'When to talk to your pediatrician', paragraphs: [copy.doctor, SEEK_CARE_NOW] },
    { heading: 'Where this guidance comes from', paragraphs: [SOURCES_NOTE] },
  ];

  const words = countWords(
    copy.intro,
    body.flatMap((block) => [...(block.paragraphs || []), ...(block.list || [])]),
  );

  return {
    slug: `${month}-month-old-milestones`,
    title: `${month}-Month-Old Milestones: What to Expect`,
    description: copy.description,
    category: 'Baby Development',
    icon: 'baby',
    readMinutes: Math.max(5, Math.round(words / 200)),
    author: 'Yarn Trails Editorial Team',
    reviewedBy: 'Pending medical review',
    updated: UPDATED,
    milestoneMonth: month,
    intro: copy.intro,
    body,
    relatedSlugs: milestoneRelatedSlugs(month),
  };
}

/** @returns {import('../data/guides.js').Guide[]} */
export function allMilestoneGuides() {
  return MILESTONE_GUIDE_MONTHS.map(buildMilestoneGuide).filter(Boolean);
}
