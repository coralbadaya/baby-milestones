/** Plus tiers and gating — see docs/monetization-strategy.md */

export const PREMIUM_STORAGE_KEY = 'yarntrailsPremium';

/**
 * Open promo: every account, signed in or not, can use Plus features
 * through the end of 31 March 2027, India time. Paid Plus stays as it is.
 * The row app_flags.plus_promo_open (enabled, ends_at) must stay in step.
 */
/** End of 31 March 2027 in India (UTC+5:30). */
export const PLUS_PROMO_ENDS_AT = '2027-03-31T18:29:59.999Z';

export const PLUS_PROMO_ENDS_LABEL = '31 March 2027';

/** @param {number} now epoch milliseconds */
export function promoOpenAt(now) {
  return now <= Date.parse(PLUS_PROMO_ENDS_AT);
}

export const PLUS_PROMO_OPEN = promoOpenAt(Date.now());

export const PLUS_PROMO_INCLUDES =
  'unlimited stories, the flipbook, your voice, HD photos, and family seats';

export const PLUS_PROMO_LINE =
  `Plus is open as a promo through ${PLUS_PROMO_ENDS_LABEL}: ${PLUS_PROMO_INCLUDES}.`;

/** Free-tier usage caps (Basic). Plus = unlimited unless noted. */
export const ENTITLEMENT_LIMITS = {
  photosPerMonth: 2,
  storiesTotal: 5,
  voiceNotesStored: 3,
  voiceNoteMaxSeconds: 30,
  viewerSeats: 2,
};

/**
 * Side-by-side limits on /premium. Values come from ENTITLEMENT_LIMITS
 * so the page and the gates stay in step.
 * tone: cap = a hard Basic/Plus ceiling, open = unlimited, none = not included.
 */
export const PLAN_LIMIT_ROWS = [
  {
    id: 'photos',
    label: 'Album photos',
    basic: { value: `${ENTITLEMENT_LIMITS.photosPerMonth} per month`, tone: 'cap' },
    plus: { value: 'Unlimited HD', tone: 'open' },
  },
  {
    id: 'stories',
    label: 'AI stories',
    basic: { value: `${ENTITLEMENT_LIMITS.storiesTotal} total`, tone: 'cap' },
    plus: { value: 'Unlimited', tone: 'open' },
  },
  {
    id: 'voiceNotes',
    label: 'Voice notes',
    basic: {
      value: `${ENTITLEMENT_LIMITS.voiceNotesStored} notes, ${ENTITLEMENT_LIMITS.voiceNoteMaxSeconds} seconds each`,
      tone: 'cap',
    },
    plus: {
      value: `Unlimited, ${ENTITLEMENT_LIMITS.voiceNoteMaxSeconds} seconds each`,
      tone: 'open',
    },
  },
  {
    id: 'flipBook',
    label: 'Flipbook',
    basic: { value: 'Preview, watermarked', tone: 'cap' },
    plus: { value: 'Full flipbook, no watermark', tone: 'open' },
  },
  {
    id: 'voiceClone',
    label: 'Your-voice narration',
    basic: { value: 'Not included', tone: 'none' },
    plus: { value: 'Every story', tone: 'open' },
  },
  {
    id: 'export4k',
    label: '4K export',
    basic: { value: 'Not included', tone: 'none' },
    plus: { value: 'Album and stories', tone: 'open' },
  },
  {
    id: 'print',
    label: 'Print',
    basic: { value: 'Full price', tone: 'cap' },
    plus: { value: '20% off + free shipping', tone: 'open' },
  },
  {
    id: 'viewers',
    label: 'Viewer seats',
    basic: { value: 'Not included', tone: 'none' },
    plus: { value: `${ENTITLEMENT_LIMITS.viewerSeats} seats`, tone: 'cap' },
  },
  {
    id: 'guides',
    label: 'Guides',
    basic: { value: 'Not included', tone: 'none' },
    plus: { value: 'Travel, shopping, records', tone: 'open' },
  },
];

/** INR is the price anchor; ROW uses USD derived as INR ÷ 100. */
export const DEFAULT_PREMIUM_CURRENCY = 'INR';

export const INR_PRICE_ANCHOR = {
  priceMonthly: 399,
  priceAnnual: 2499,
  priceBundle: 3999,
  priceGift: 2999,
};

/** @param {number} inrWholeRupees */
export function deriveUsdAmountFromInr(inrWholeRupees) {
  return inrWholeRupees / 100;
}

/** @param {{ priceMonthly: number, priceAnnual: number, priceBundle: number, priceGift: number }} inr */
export function buildUsdPricesFromInr(inr) {
  return {
    priceMonthly: deriveUsdAmountFromInr(inr.priceMonthly),
    priceAnnual: deriveUsdAmountFromInr(inr.priceAnnual),
    priceBundle: deriveUsdAmountFromInr(inr.priceBundle),
    priceGift: deriveUsdAmountFromInr(inr.priceGift),
  };
}

/** Display + checkout amounts — USD is always derived from INR anchor. */
export const PREMIUM_CURRENCIES = {
  INR: { ...INR_PRICE_ANCHOR },
  USD: buildUsdPricesFromInr(INR_PRICE_ANCHOR),
};

/** @typedef {'IN' | 'ROW'} BillingRegion */

export const BILLING_REGIONS = {
  IN: { currency: 'INR', provider: 'razorpay', label: 'India' },
  ROW: { currency: 'USD', provider: 'stripe', label: 'International' },
};

export const PLUS_SKUS = Object.freeze([
  'plus_monthly',
  'plus_annual',
  'first_year_bundle',
  'gift_subscription',
]);

export const SKU_LABELS = {
  plus_monthly: 'Plus monthly',
  plus_annual: 'First year (annual)',
  first_year_bundle: 'First year + linen hardcover',
  gift_subscription: 'Gift first year',
};

/** Staff/docs only — parent UI shows currency amounts without naming providers. */
export const PREMIUM_CHECKOUT_NOTE_INR =
  'INR checkout (Razorpay).';

export const PREMIUM_CHECKOUT_NOTE_USD =
  'USD checkout (Stripe).';

export const PLANS = {
  basic: {
    id: 'basic',
    name: 'Yarn Trails Basic',
    priceMonthly: 0,
    priceAnnual: 0,
    currency: 'INR',
    /** Short marketing lines. /premium renders PLAN_LIMIT_ROWS instead. */
    features: [
      'Unlimited milestone tracking with captions',
      '2 photos per month in your album',
      '5 AI stories — full quality with narration',
      '3 voice notes (30 seconds each)',
      'Flipbook preview with a soft watermark',
    ],
  },
  plus: {
    id: 'plus',
    name: 'Yarn Trails Plus',
    priceMonthly: PREMIUM_CURRENCIES.INR.priceMonthly,
    priceAnnual: PREMIUM_CURRENCIES.INR.priceAnnual,
    priceBundle: PREMIUM_CURRENCIES.INR.priceBundle,
    priceGift: PREMIUM_CURRENCIES.INR.priceGift,
    currency: 'INR',
    trialDays: 7,
    annualTrialDays: 7,
    features: [
      'Full flipbook — every look, no watermark',
      'Unlimited AI stories — 4 personas, 2 art styles, narration',
      'Unlimited voice notes and HD photo storage',
      '4K export of album and stories',
      '20% off print orders + free shipping',
      '2 viewer seats for grandparents or partners',
      'Premium editorial, travel, shopping, assistant, vaccination export',
    ],
  },
};

/** Alias for legacy imports (`PLANS.premium`, AuthContext local trial). */
PLANS.premium = PLANS.plus;

/** @deprecated use PLANS.plus */
export const PLANS_LEGACY = { premium: PLANS.plus, free: PLANS.basic };

/** Feature keys for PremiumGate */
export const PREMIUM_FEATURES = {
  aiStory: 'aiStory',
  flipBookFull: 'flipBookFull',
  voiceNotes: 'voiceNotes',
  voiceClone: 'voiceClone',
  hdPhotos: 'hdPhotos',
  export4k: 'export4k',
  printDiscount: 'printDiscount',
  viewerSeats: 'viewerSeats',
  editorialFocus: 'editorialFocus',
  travelLongHaul: 'travelLongHaul',
  shoppingPremiumEdit: 'shoppingPremiumEdit',
  vaccinationExport: 'vaccinationExport',
  assistantAdvanced: 'assistantAdvanced',
};

export const PREMIUM_FEATURE_COPY = {
  [PREMIUM_FEATURES.aiStory]: {
    title: 'AI story',
    teaser: 'Turn this month into a illustrated story with narration — unlimited on Plus.',
  },
  [PREMIUM_FEATURES.flipBookFull]: {
    title: 'Full flip-book',
    teaser: 'Unlock the flipbook, every look, and no watermark.',
  },
  [PREMIUM_FEATURES.voiceNotes]: {
    title: 'Voice notes',
    teaser: 'Save unlimited 30-second voice memos on Plus.',
  },
  [PREMIUM_FEATURES.voiceClone]: {
    title: 'Your voice narration',
    teaser: 'Record once — AI narrates every story in your voice, in your language.',
  },
  [PREMIUM_FEATURES.hdPhotos]: {
    title: 'HD photos',
    teaser: 'Upload without limits — full resolution on Plus.',
  },
  [PREMIUM_FEATURES.export4k]: {
    title: '4K export',
    teaser: 'Export your album and stories in 4K for sharing and keepsakes.',
  },
  [PREMIUM_FEATURES.printDiscount]: {
    title: 'Print discount',
    teaser: '20% off every print order and free shipping with Plus.',
  },
  [PREMIUM_FEATURES.viewerSeats]: {
    title: 'Viewer seats',
    teaser: 'Invite two grandparents or partners to view the flip-book.',
  },
  [PREMIUM_FEATURES.editorialFocus]: {
    title: 'Premium editorial',
    teaser: 'Unlock curated guides for travel, wellness, and life with your little one.',
  },
  [PREMIUM_FEATURES.travelLongHaul]: {
    title: 'Long-haul travel guide',
    teaser: 'City-specific tips for Dubai, London, New York, and more.',
  },
  [PREMIUM_FEATURES.shoppingPremiumEdit]: {
    title: 'Premium brand edit',
    teaser: 'Our curated shortlist of investment pieces worth buying once.',
  },
  [PREMIUM_FEATURES.vaccinationExport]: {
    title: 'Export & print',
    teaser: 'PDF records for your pediatrician and travel.',
  },
  [PREMIUM_FEATURES.assistantAdvanced]: {
    title: 'Concierge assistant',
    teaser: 'Ask anything, anytime — an assistant that knows your baby\'s age and history.',
  },
};

/** Stripe Price lookup keys (configured in Stripe dashboard). */
export const STRIPE_PRICE_KEYS = {
  plusMonthly: 'plus_monthly',
  plusAnnual: 'plus_annual',
  firstYearBundle: 'first_year_bundle',
  giftSubscription: 'gift_subscription',
};

/** Stripe Price IDs — ROW / USD only (India uses Razorpay). */
export const STRIPE_PRICE_ENV = {
  USD: {
    plus_monthly: ['STRIPE_PRICE_PLUS_MONTHLY_USD', 'STRIPE_PRICE_PLUS_MONTHLY'],
    plus_annual: ['STRIPE_PRICE_PLUS_ANNUAL_USD', 'STRIPE_PRICE_PLUS_ANNUAL'],
    first_year_bundle: ['STRIPE_PRICE_FIRST_YEAR_BUNDLE_USD', 'STRIPE_PRICE_FIRST_YEAR_BUNDLE'],
    gift_subscription: ['STRIPE_PRICE_GIFT_USD', 'STRIPE_PRICE_GIFT'],
  },
};

/** Staff admin matrix (read-only display). */
export const BILLING_PLAN_MATRIX = PLUS_SKUS.map((sku) => ({
  sku,
  label: SKU_LABELS[sku] || sku,
  inr: INR_PRICE_ANCHOR[
    sku === 'plus_monthly' ? 'priceMonthly'
      : sku === 'plus_annual' ? 'priceAnnual'
        : sku === 'first_year_bundle' ? 'priceBundle'
          : 'priceGift'
  ],
  usd: PREMIUM_CURRENCIES.USD[
    sku === 'plus_monthly' ? 'priceMonthly'
      : sku === 'plus_annual' ? 'priceAnnual'
        : sku === 'first_year_bundle' ? 'priceBundle'
          : 'priceGift'
  ],
  indiaProvider: 'razorpay',
  rowProvider: 'stripe',
}));

/**
 * Questions on /pricing, also served to search engines with FAQ markup.
 * Keep the answers true to how payment works today: UPI, matched by hand,
 * 30 days for monthly and one year for the rest, counted from approval,
 * nothing renews by itself (see supabase/migrations/20261213224000_upi_payments.sql).
 */
export const PRICING_FAQS = [
  {
    q: 'Is Yarn Trails free?',
    a: 'Yes. Basic is free forever: milestone tracking, vaccines, guides, and a starter Album with '
      + `${ENTITLEMENT_LIMITS.photosPerMonth} photos a month and ${ENTITLEMENT_LIMITS.storiesTotal} AI stories. No card needed.`,
  },
  {
    q: 'How do I pay for Plus?',
    a: 'In India, by UPI. Pick a plan, pay the amount shown with the note, then tap "I have paid". '
      + 'Plus starts once we confirm the payment, usually the same day.',
  },
  {
    q: 'Does Plus renew on its own?',
    a: 'No. Monthly gives you 30 days and the yearly plans give you a year, counted from the day your payment is confirmed. '
      + 'Nothing is taken again; you decide whether to pay again.',
  },
  {
    q: 'What happens when Plus ends?',
    a: 'Nothing you saved is deleted. The Basic limits apply again to new photos, stories and voice notes.',
  },
  ...(PLUS_PROMO_OPEN
    ? [{
      q: 'Why pay while the promo is on?',
      a: `Every account can use Plus features free until ${PLUS_PROMO_ENDS_LABEL}. `
        + 'Paid Plus is counted from the day it is confirmed, so a year bought now carries on after the promo ends.',
    }]
    : []),
  {
    q: 'I have an access or gift code. Where do I use it?',
    a: 'Sign in, then enter it in the code box on the Plus card on this page.',
  },
];
