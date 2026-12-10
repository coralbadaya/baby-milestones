/**
 * A ready story for every month of the first year, so no page of the book is
 * ever empty. Each follows that month's chapter (`bookChapters.js`). `{name}`
 * becomes the baby's name. They are samples: shown and marked as such until
 * the parent edits one or has one written from their photos, and never
 * counted as "written".
 *
 * Page types match generated stories: opening · body · milestone · closing.
 */
export const DEFAULT_MONTH_STORIES = [
  {
    month: 1,
    title: 'Hello, world',
    pages: [
      { type: 'opening', text: 'Before the sun was quite awake, a very small someone arrived, and the whole house learned to whisper.' },
      { type: 'body', text: '{name} slept in the crook of an arm, warm as fresh bread, while the grown-ups counted ten fingers and ten toes, and then counted them again.' },
      { type: 'milestone', text: 'One morning, {name} lifted a wobbly head for a moment, just long enough to look around and decide the world would do.' },
      { type: 'closing', text: 'Goodnight, little one. Everything is new, and you are home.' },
    ],
  },
  {
    month: 2,
    title: 'First smiles',
    pages: [
      { type: 'opening', text: 'There is a secret every baby keeps for a few weeks, and then, one ordinary afternoon, gives away.' },
      { type: 'body', text: '{name} looked up from the changing mat, eyes wide and serious, as if thinking very hard about something important.' },
      { type: 'milestone', text: 'Then came the smile: gummy, lopsided, and so sudden that everyone in the room forgot what they had been saying. After that came coos and gurgles, a whole new language.' },
      { type: 'closing', text: 'Sleep now, smiler. We will be here when you wake, waiting for the next one.' },
    ],
  },
  {
    month: 3,
    title: 'Reaching out',
    pages: [
      { type: 'opening', text: 'Hands are wonderful things, and this month {name} found out they were attached.' },
      { type: 'body', text: 'Fingers curled around a rattle, a sleeve, a strand of hair that did not wish to be held quite so tightly.' },
      { type: 'milestone', text: '{name} held that head steady now, and turned it towards every voice, every rustle, every song hummed from the kitchen.' },
      { type: 'closing', text: 'Tiny hands, big discoveries. Rest them now, little explorer.' },
    ],
  },
  {
    month: 4,
    title: 'Rolls & giggles',
    pages: [
      { type: 'opening', text: 'Nobody told {name} the floor was meant to stay the right way up.' },
      { type: 'body', text: 'A little push, a little kick, a look of great surprise, and suddenly the ceiling was where the floor had been.' },
      { type: 'milestone', text: 'And with the roll came the giggle: a real laugh, bubbling up from somewhere deep, at peekaboo, at funny faces, at nothing at all.' },
      { type: 'closing', text: 'Roll into your dreams, giggler. The world will still be spinning in the morning.' },
    ],
  },
  {
    month: 5,
    title: 'Sitting pretty',
    pages: [
      { type: 'opening', text: 'From down on the blanket, the world had always looked very tall.' },
      { type: 'body', text: 'So {name}, propped on cushions and held by careful hands, sat up and took a proper look.' },
      { type: 'milestone', text: 'There was the window, the cat, the spoon on the table, and everyone watching {name} the way you watch a sunrise.' },
      { type: 'closing', text: 'A front-row seat to the world, and tomorrow there will be even more to see.' },
    ],
  },
  {
    month: 6,
    title: 'Tastes of everything',
    pages: [
      { type: 'opening', text: 'Half a year old, and {name} had noticed something: everyone else was eating, and it looked delicious.' },
      { type: 'body', text: 'The first spoonful arrived soft and green. {name} made a face of deep suspicion, then opened wide for more.' },
      { type: 'milestone', text: 'Mashed banana, a little rice, something orange that ended up mostly on a cheek. Every meal was an adventure, and every bib earned its keep.' },
      { type: 'closing', text: 'Full tummy, sleepy eyes. Goodnight, little taster.' },
    ],
  },
  {
    month: 7,
    title: 'On the move',
    pages: [
      { type: 'opening', text: 'For months, the toy across the room had been a dream. This month, it became a plan.' },
      { type: 'body', text: '{name} rocked on hands and knees, back and forth, back and forth, like a little boat getting ready to sail.' },
      { type: 'milestone', text: 'And then, off they went, crawling and scooting, until no corner was safe and no shoe went unchewed.' },
      { type: 'closing', text: 'All that travelling makes for heavy eyelids. Rest now, our little voyager.' },
    ],
  },
  {
    month: 8,
    title: 'Pull to stand',
    pages: [
      { type: 'opening', text: 'The sofa was not just a sofa any more. It was a mountain, and {name} meant to climb it.' },
      { type: 'body', text: 'Small hands grabbed the cushion edge. Knees wobbled. Faces in the room went very still.' },
      { type: 'milestone', text: 'Up came {name}, standing tall and proud, holding on with all ten fingers and looking around as if to say, "Did you see that?"' },
      { type: 'closing', text: 'We saw, little climber. Every bit of it. Now lie down; tomorrow you will reach higher still.' },
    ],
  },
  {
    month: 9,
    title: 'First words',
    pages: [
      { type: 'opening', text: 'All year, {name} had been listening: to songs, to stories, to the soft talk at bedtime.' },
      { type: 'body', text: 'Babbles turned into ba-ba and da-da and ma-ma, tried out loud like new shoes, just to see how they fit.' },
      { type: 'milestone', text: 'And one day a sound came out that meant something: a name, said on purpose, with a grin that knew exactly what it had done.' },
      { type: 'closing', text: 'Say it again tomorrow, little talker. We will never tire of hearing it.' },
    ],
  },
  {
    month: 10,
    title: 'Cruising',
    pages: [
      { type: 'opening', text: 'Standing was good. But standing and going somewhere was even better.' },
      { type: 'body', text: '{name} shuffled along the sofa, one hand over the other, to the table, to the chair, to whoever was holding a biscuit.' },
      { type: 'milestone', text: 'Sometimes one hand let go, just for a moment, and the whole room held its breath.' },
      { type: 'closing', text: 'One hand, then no hands. Soon, little cruiser, soon.' },
    ],
  },
  {
    month: 11,
    title: 'Almost walking',
    pages: [
      { type: 'opening', text: 'There is a moment before every big thing when you stand very still and gather your courage.' },
      { type: 'body', text: '{name} stood alone in the middle of the room, arms out like a tightrope walker, toes gripping the floor.' },
      { type: 'milestone', text: 'One step, a wobble, a sit-down on a well-padded bottom, and then up again, braver than before.' },
      { type: 'closing', text: 'The bravest little steps are the first ones. Dream of where they will take you.' },
    ],
  },
  {
    month: 12,
    title: 'Happy birthday',
    pages: [
      { type: 'opening', text: 'One year ago, the house learned to whisper. Today, it is full of balloons.' },
      { type: 'body', text: 'There was cake, and most of it ended up in {name}’s hair. There were songs, and {name} clapped along, a little off the beat.' },
      { type: 'milestone', text: 'A candle flickered, little feet took a few proud steps, and everyone who loves {name} gathered close.' },
      { type: 'closing', text: 'One year of you. Forever for us. Happy birthday, darling one.' },
    ],
  },
];

const STAND_INS = /^(?:(?:your|our|the)\s+)?(?:little one|baby)$/i;

/** The app's stand-ins for a baby with no name yet ("Your baby", "Your little one") are not names. */
export const isStandInName = (name) => STAND_INS.test(String(name || '').trim());

const BY_MONTH = new Map(DEFAULT_MONTH_STORIES.map((story) => [story.month, story]));

/**
 * The default story for a month, with the baby's name in it.
 * @param {number} month 1–12
 * @param {string} [babyName]
 * @returns {{ id: string, title: string, pages: { type: string, text: string }[], story_month: number, language: 'en' }}
 */
export function defaultMonthStory(month, babyName) {
  const m = Math.max(1, Math.min(12, Math.round(Number(month) || 1)));
  const story = BY_MONTH.get(m);
  // The app's stand-ins for a baby with no name yet ("Your little one") are not names.
  const given = (babyName || '').trim();
  const name = !given || STAND_INS.test(given) ? 'our little one' : given;
  // "our little one" starts a sentence with a capital, like a name would.
  const fill = (text) => text.replace(/\{name\}/g, (match, at) => (
    at === 0 || /[.!?]\s+$|["“]$/.test(text.slice(0, at)) ? name.charAt(0).toUpperCase() + name.slice(1) : name
  ));
  return {
    id: `default-${m}`,
    title: fill(story.title),
    pages: story.pages.map((page) => ({ ...page, text: fill(page.text) })),
    story_month: m,
    language: 'en',
  };
}

export default DEFAULT_MONTH_STORIES;
