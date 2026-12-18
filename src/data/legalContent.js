/**
 * Starter copy for legal, trust, and company pages.
 *
 * IMPORTANT: This is drafted placeholder copy intended for review. The legal
 * pages (Privacy, Terms, Cookies) MUST be reviewed by a qualified lawyer for
 * your jurisdiction(s) before launch. Effective dates are placeholders.
 *
 * @typedef {{ label: string, to: string }} ContentLink
 * @typedef {{ text: string, href: string }} FactLink
 * @typedef {{ heading?: string, paragraphs?: string[], list?: string[], facts?: [label: string, value: string | FactLink[]][], tone?: 'boundary', sources?: ContentLink[] }} ContentBlock
 * @typedef {{ src: string, alt: string }} ContentPortrait
 * @typedef {{ heading: string, list: string[] }} ContentOfferings
 * @typedef {{ title: string, icon: string, layout?: 'brief' | 'policy', surface?: 'ivory' | 'sand' | 'white', statusLabel?: string, updated?: string, intro?: string, note?: string, portrait?: ContentPortrait, offerings?: ContentOfferings, related?: ContentLink[], body: ContentBlock[] }} ContentPage
 */
import { ALBUM_NAME, BRAND_DESCRIPTION, BRAND_NAME, BRAND_SLUG, CONTACT_EMAIL, CONTACT_PHONE, CONTACT_PHONE_DISPLAY, FOUNDER_NAME, HOME_COUNTRY_NAME, SITE_URL, SOCIAL_HANDLE, SOCIAL_LINKS, WHATSAPP_URL, isLiveSocialUrl } from '../constants/brand.js';
import { INR_PRICE_ANCHOR } from '../constants/premium.js';
import { ROUTES } from '../routes.js';

const RELATED = {
  research: { to: ROUTES.editorialPolicy, label: 'How We Research' },
  reviewers: { to: ROUTES.reviewers, label: 'Medical Reviewers' },
  sources: { to: ROUTES.sources, label: 'Sources & Citations' },
  disclaimer: { to: ROUTES.medicalDisclaimer, label: 'Medical Disclaimer' },
};

const SOURCE_CHIPS = [
  { label: 'WHO', to: ROUTES.sources },
  { label: 'CDC', to: ROUTES.sources },
  { label: 'AAP', to: ROUTES.sources },
  { label: 'IAP', to: ROUTES.sources },
];

const REVIEW_NOTE =
  'This is drafted starter content for review. Please have it reviewed by a qualified professional before relying on it or publishing.';

const EFFECTIVE = 'June 29, 2026';

const rupees = (n) => `₹${Number(n).toLocaleString('en-IN')}`;

/** @type {Record<string, ContentPage>} */
export const PAGES = {
  about: {
    title: 'About Us',
    icon: '',
    layout: 'brief',
    surface: 'sand',
    portrait: { src: '/coral.jpg', alt: `${FOUNDER_NAME}, founder of Yarn Trails` },
    related: [RELATED.research, RELATED.sources, RELATED.disclaimer],
    intro: `${FOUNDER_NAME} left a customer-facing banking career to be a full-time mother, and built Yarn Trails for the mothers a few months behind her.`,
    body: [
      {
        heading: `From ${FOUNDER_NAME}`,
        paragraphs: [
          'I’m Coral. I spent my days face to face with customers in banking. Then I became a full-time mother, and the days changed shape.',
          'The first months hold a great deal at once. You are learning your baby, finding your own feet again, and trying not to miss what is ordinary and dear. I wanted one calm place for all of that. Something you can open with one hand, when the house is quiet and you are tired.',
          'Yarn Trails comes from that life, for mothers who are in it now. Take the month you are in. Keep a few memories. Look after yourself along the same path.',
        ],
      },
      {
        // The plain facts in one place: what it is, who founded it, what it costs, how to reach us.
        heading: `${BRAND_NAME} at a glance`,
        facts: [
          ['What it is', BRAND_DESCRIPTION.replace(`${BRAND_NAME} is a`, 'A')],
          ['Founded by', FOUNDER_NAME],
          ['Run from', HOME_COUNTRY_NAME],
          ['Who it is for', 'Parents of babies and children up to three years, starting with families in India.'],
          ['What it costs', `Milestones, the vaccination schedule and guides are free. Plus is ${rupees(INR_PRICE_ANCHOR.priceMonthly)} a month or ${rupees(INR_PRICE_ANCHOR.priceAnnual)} a year in India.`],
          ['Contact', [
            { text: CONTACT_EMAIL, href: `mailto:${CONTACT_EMAIL}` },
            { text: `Call ${CONTACT_PHONE_DISPLAY}`, href: `tel:${CONTACT_PHONE}` },
            { text: 'WhatsApp', href: WHATSAPP_URL },
          ]],
          // Only the profiles that exist, so nothing here points at somebody else's account.
          ['Elsewhere', SOCIAL_LINKS.filter((link) => isLiveSocialUrl(link.url)).map((link) => ({ text: `${link.label} @${SOCIAL_HANDLE}`, href: link.url }))],
        ],
      },
    ],
    offerings: {
      heading: 'What you’ll find here',
      list: [
        'Month-by-month baby milestones, play activities, and “Watch For” signs to raise with your pediatrician, from newborn to three years',
        'Postpartum recovery and self-care for the mother, not only the baby',
        'Vaccination tracking, shopping checklists, and age-aware travel notes',
        'Guides on development, recovery, and choosing a baby album — written to answer real questions',
        'A private baby album on Plus: stories and a flip-book from the photos and milestones you already keep',
      ],
    },
  },

  contact: {
    title: 'Contact Us',
    icon: 'envelope',
    intro: 'Questions, partnership ideas, or just a hello. Product thoughts belong on the Share feedback page.',
    body: [
      {
        heading: 'Email',
        paragraphs: [`The fastest way to reach us is by email at ${CONTACT_EMAIL}. We aim to reply within a few business days.`],
      },
      {
        heading: 'Phone and WhatsApp',
        paragraphs: [`Call or WhatsApp ${CONTACT_PHONE_DISPLAY}.`],
      },
      {
        heading: 'Who you are writing to',
        paragraphs: [`${BRAND_NAME} was founded by ${FOUNDER_NAME} and is run from ${HOME_COUNTRY_NAME}. The About page tells the story.`],
      },
      {
        heading: 'Press & partnerships',
        paragraphs: [`For media or partnership enquiries, email ${CONTACT_EMAIL} with "Press" or "Partnership" in the subject line.`],
      },
      {
        heading: 'A note on medical questions',
        paragraphs: [
          'We cannot provide medical advice or respond to individual health concerns. For anything urgent, please contact your pediatrician, your obstetric provider, or your local emergency number.',
        ],
      },
    ],
  },

  editorialPolicy: {
    title: 'How We Research',
    icon: 'microscope',
    layout: 'brief',
    related: [RELATED.reviewers, RELATED.sources, RELATED.disclaimer],
    intro: 'Our editorial process exists to keep ' + BRAND_NAME + ' accurate, current, and trustworthy.',
    body: [
      {
        heading: 'Evidence-first',
        paragraphs: [
          'Our developmental and health content is built on guidance from recognized authorities such as the WHO, the CDC, the AAP, and national pediatric bodies. We summarize and link to primary sources on our Sources & Citations page.',
        ],
      },
      {
        heading: 'Review & updates',
        list: [
          'Content is drafted by our editorial team and checked against published guidelines',
          'Health-related guides are not yet reviewed by a named clinician',
          'We date each guide and revisit it as guidance evolves',
          'Corrections are welcome — email us and we will investigate promptly',
        ],
      },
      {
        heading: 'What we will never do',
        tone: 'boundary',
        list: [
          'Present opinion as medical fact',
          'Use fear to drive engagement',
          'Recommend products purely for commercial reasons',
        ],
      },
    ],
  },

  reviewers: {
    title: 'Medical Reviewers',
    icon: 'stethoscope',
    layout: 'brief',
    related: [RELATED.research, RELATED.sources, RELATED.disclaimer],
    intro: 'How our content is checked. Milestone and vaccination pages follow published guidance from the WHO, CDC, AAP, and the Indian Academy of Pediatrics (IAP). They are not personal medical advice.',
    body: [
      {
        sources: SOURCE_CHIPS,
        paragraphs: [
          'We are inviting practising paediatricians and obstetric clinicians in India to review our guides. Their names and credentials will appear here once they have signed off. Until then, every guide lists its sources and the date it was last checked.',
          'No paediatrician, obstetrician, midwife, or dietitian is listed on this page, because none has been appointed yet. Do not read any page as doctor-approved.',
        ],
      },
      {
        heading: 'What a review will mean',
        paragraphs: [
          'When a clinician reviews a guide, this page will name them, their credentials, and the topics they reviewed. A medical review still will not be personal medical advice.',
          'Until then, use How We Research and Sources & Citations to see how a page was written. Decisions about your family belong with your paediatrician or obstetrician.',
        ],
      },
    ],
  },

  privacy: {
    title: 'Privacy Policy',
    icon: 'shield',
    layout: 'policy',
    related: [RELATED.disclaimer, RELATED.research, RELATED.sources],
    updated: 'December 11, 2026',
    note: REVIEW_NOTE,
    intro: `Your privacy matters to us. This policy explains what information ${BRAND_NAME} handles and how.`,
    body: [
      {
        heading: 'Information we handle',
        list: [
          'Baby and care data you enter (e.g. birth date, milestone checks, vaccine records) — stored in your browser\u2019s local storage by default, and in your account if you sign in',
          'Optional contact details you provide (e.g. newsletter email)',
          'Cookieless page counts from Vercel Web Analytics on public pages. These are not tied to your account.',
          'First-party operational analytics if you accept analytics (page views and key product events). Raw IP is kept for 30 days for fraud and debugging, then hashed. This data is for staff product insights only and is not sold. Optional Google Analytics may also load when configured.',
        ],
      },
      {
        heading: `One account for Yarn Trails and ${ALBUM_NAME}`,
        paragraphs: [
          `Your ${BRAND_NAME} account also signs you in to ${ALBUM_NAME}, our baby album studio at book.yarntrails.com, and an account made there signs you in here. Signing in or out on one signs you in or out on the other in the same browser. To make this work, your sign-in is kept in a cookie that both sites can read.`,
          'Each site keeps its own record of whether you use it, when you first did, and how you arrived (for example by signing up, or by sending your baby album to the album studio). Your baby and care data here is not shared with the album studio unless you send an album there yourself.',
        ],
      },
      {
        heading: 'How we use it',
        list: [
          'To provide and personalize the milestone and care experience',
          'To respond to your enquiries',
          'To improve the product in aggregate',
        ],
      },
      {
        heading: 'Your choices',
        list: [
          'Clear locally stored data anytime from your browser settings',
          'Unsubscribe from emails using the link in any message',
          'Contact us to ask about the data we hold',
        ],
      },
      {
        heading: 'Contact',
        paragraphs: [`Questions about privacy? Email ${CONTACT_EMAIL}.`],
      },
    ],
  },

  terms: {
    title: 'Terms of Service',
    icon: 'scales',
    layout: 'policy',
    related: [RELATED.disclaimer, RELATED.research, RELATED.sources],
    updated: EFFECTIVE,
    note: REVIEW_NOTE,
    intro: `By using ${BRAND_NAME}, you agree to these terms.`,
    body: [
      {
        heading: 'Use of the service',
        paragraphs: [
          BRAND_NAME + ' is provided for your personal, non-commercial use. You agree to use it lawfully and not to misuse or attempt to disrupt the service.',
        ],
      },
      {
        heading: 'No medical advice',
        paragraphs: [
          'Content is educational only and is not medical advice. You are responsible for decisions about your and your child\u2019s health, and should consult qualified professionals.',
        ],
      },
      {
        heading: 'Disclaimers & liability',
        paragraphs: [
          'The service is provided "as is" without warranties of any kind. To the maximum extent permitted by law, we are not liable for damages arising from your use of the service.',
        ],
      },
      {
        heading: 'Changes',
        paragraphs: ['We may update these terms; continued use after changes constitutes acceptance.'],
      },
    ],
  },

  cookies: {
    title: 'Cookie Policy',
    icon: 'cookie',
    layout: 'policy',
    related: [RELATED.disclaimer, RELATED.research, RELATED.sources],
    updated: EFFECTIVE,
    note: REVIEW_NOTE,
    intro: `This policy explains how ${BRAND_NAME} uses cookies and similar technologies.`,
    body: [
      {
        heading: 'What we use',
        list: [
          'Essential storage required for the app to function (e.g. saving your entries locally)',
          'Cookieless Vercel Web Analytics page counts on public pages, so we can see aggregate sources. This does not use a cookie.',
          'Optional first-party analytics (and Google Analytics, when configured) after you accept. First-party events are stored internally for staff Insights. IP addresses are retained for 30 days, then hashed. We do not sell this data.',
        ],
      },
      {
        heading: 'Managing cookies',
        paragraphs: [
          'We ask for your consent before collecting first-party operational analytics or loading Google Analytics (including for visitors in the EU and UK). You can accept analytics or continue with essential storage only.',
          'You can change your choice anytime via Cookie preferences in the footer. You can also control or delete cookies through your browser settings. Disabling some storage may affect functionality such as saving your data between visits.',
        ],
      },
    ],
  },

  medicalDisclaimer: {
    title: 'Medical Disclaimer',
    icon: 'medical',
    layout: 'brief',
    related: [RELATED.reviewers, RELATED.research, RELATED.sources],
    updated: EFFECTIVE,
    intro: `Please read this disclaimer carefully before relying on any content from ${BRAND_NAME}.`,
    body: [
      {
        heading: 'Educational information only',
        paragraphs: [
          'All content on ' + BRAND_NAME + ', including milestones, care guides, and articles, is provided for general educational and informational purposes only. It is not medical advice and is not a substitute for professional diagnosis, treatment, or the guidance of your pediatrician or obstetric provider.',
        ],
      },
      {
        heading: 'No professional relationship',
        paragraphs: [
          'Using this service does not create a doctor\u2013patient or any professional relationship. Developmental ranges describe what is typical, not a deadline or diagnosis.',
        ],
      },
      {
        heading: 'In an emergency',
        paragraphs: [
          'If you believe your child or you may be experiencing a medical emergency, call your pediatrician, your obstetric provider, or your local emergency number immediately.',
        ],
      },
    ],
  },

  accessibility: {
    title: 'Accessibility Statement',
    icon: 'accessibility',
    layout: 'policy',
    related: [RELATED.disclaimer, RELATED.research, RELATED.sources],
    updated: EFFECTIVE,
    intro: `${BRAND_NAME} is committed to being usable by as many people as possible, regardless of ability.`,
    body: [
      {
        heading: 'Our commitment',
        paragraphs: [
          'We aim to meet widely recognized accessibility standards (WCAG 2.1 AA as a target) and continually improve the experience for users of assistive technologies.',
        ],
      },
      {
        heading: 'What we do',
        list: [
          'Semantic, keyboard-navigable markup',
          'Sufficient color contrast and readable typography',
          'Descriptive labels for interactive controls',
        ],
      },
      {
        heading: 'Feedback',
        paragraphs: [
          `Found an accessibility barrier? Please email ${CONTACT_EMAIL} so we can fix it. We welcome your feedback.`,
        ],
      },
    ],
  },
};

/**
 * Frequently asked questions. Doubles as the source for FAQPage structured data.
 * @type {{ q: string, a: string }[]}
 */
export const FAQS = [
  {
    q: `What is ${BRAND_NAME}?`,
    a: BRAND_NAME + ' is a baby milestone tracker and companion for early motherhood: month-by-month development, postpartum care, parenting guides, and a private baby album. It is not a knitting yarn crawl. It is educational, not medical advice.',
  },
  {
    q: `Is ${BRAND_NAME} a knitting or yarn shop?`,
    a: `No. ${BRAND_DESCRIPTION}`,
  },
  {
    q: `Who runs ${BRAND_NAME}?`,
    a: `${BRAND_NAME} was founded by ${FOUNDER_NAME}, who left a customer-facing career in banking to be a full-time mother, and built it for the mothers a few months behind. The About page tells the story. It is run from ${HOME_COUNTRY_NAME}, by the same team as ${ALBUM_NAME} at book.yarntrails.com and the gift boxes at gifts.yarntrails.com.`,
  },
  {
    q: `How do I contact ${BRAND_NAME}?`,
    a: `Email ${CONTACT_EMAIL}, call or WhatsApp ${CONTACT_PHONE_DISPLAY}, or use the form on the Contact page. We aim to reply within a few business days. We cannot answer individual medical questions.`,
  },
  {
    q: `What is ${ALBUM_NAME}?`,
    a: `${ALBUM_NAME} is the baby album: the first year month by month, with your photos, a story for each month, and a flipbook to share. It starts on this site under Album, and the album studio at book.yarntrails.com turns it into a designed album you can print or download.`,
  },
  {
    q: `What are ${BRAND_NAME} gift boxes?`,
    a: 'Keepsake gift boxes for a baby or child, at gifts.yarntrails.com: an album made for them, a toy, something to wear and a card in your words, packed in one box. You choose the age and what goes in, then send a request.',
  },
  {
    q: 'Is it Yarn Trails or yarntrails?',
    a: `Both refer to the same product. The brand is written ${BRAND_NAME} (two words). The website is ${BRAND_SLUG} — one word — at ${SITE_URL.replace('https://', '')}. On Instagram, YouTube and Pinterest we are @${SOCIAL_HANDLE}; accounts called ${BRAND_SLUG} there belong to other people. The yarn is the thread through the first years.`,
  },
  {
    q: `Who is ${BRAND_NAME} for?`,
    a: 'New and expecting mothers — and the people supporting them — during the first three years. The product is designed for quiet, considered use, including at 3am.',
  },
  {
    q: 'What kind of guides and stories does Yarn Trails publish?',
    a: 'Editorial guides cover baby development, postpartum recovery, vaccinations, and choosing a baby album. Community feed, recipes, and tips are shared by mothers. Private AI stories in Plus are generated from your own photos and milestones — they are not public articles.',
  },
  {
    q: 'How can I share a memory or tip?',
    a: 'Open Community from the main navigation, then choose Create to share a milestone, recipe, or parenting tip.',
  },
  {
    q: `Is ${BRAND_NAME} a substitute for my pediatrician?`,
    a: 'No. ' + BRAND_NAME + ' is educational only and is not medical advice. Always consult your pediatrician or obstetric provider for health decisions.',
  },
  {
    q: 'My baby hasn\u2019t hit a milestone yet — should I worry?',
    a: 'Development is a range, not a race. Milestone windows describe what is typical, not a deadline. If you have concerns, your pediatrician is the right person to ask.',
  },
  {
    q: 'Where can I read baby monthly milestones month by month?',
    a: `The baby monthly milestones guide at ${SITE_URL}/guides/baby-monthly-milestones covers newborn to 36 months. Tick skills on My Baby at ${SITE_URL}/baby, and open each month page for Watch For notes. Educational only — confirm concerns with your pediatrician.`,
  },
  {
    q: 'Where does your milestone information come from?',
    a: 'Our content is based on guidance from recognized authorities such as the WHO, CDC, and AAP. See our Sources & Citations page for details.',
  },
  {
    q: 'Is my data private?',
    a: 'By default, the baby and care data you enter is stored locally in your browser. See our Privacy Policy for full details.',
  },
  {
    q: `Does ${BRAND_NAME} support different vaccination schedules?`,
    a: 'Yes. You can choose between India, CDC, or a custom schedule, and track doses with reminders. Always follow the schedule your pediatrician recommends.',
  },
  {
    q: `Is ${BRAND_NAME} free?`,
    a: 'Core features are free. A Premium tier offers additional tools — see the Premium page for what is included.',
  },
  {
    q: 'Where can I read about starting solids and baby food?',
    a: `See the Starting solids guide at ${SITE_URL}/guides/starting-solids-guide for readiness signs and safety. Indian first-food ideas are in the Indian baby food recipes guide at ${SITE_URL}/guides/indian-baby-food-recipes. Community recipes are on the app under Community.`,
  },
  {
    q: 'Does Yarn Trails have a vaccination tracker for India?',
    a: `Yes. Open Vaccination to log India IAP/UIP-style, CDC, or custom doses. The India tracker guide at ${SITE_URL}/guides/vaccination-tracker-india and the first-year overview at ${SITE_URL}/guides/first-year-vaccination-schedule explain how schedules are grouped — always follow your pediatrician.`,
  },
  {
    q: 'Where are nursery rhymes and lullabies for babies?',
    a: `Free editorial guides: nursery rhymes at ${SITE_URL}/guides/nursery-rhymes-for-babies and lullabies at ${SITE_URL}/guides/lullabies-for-babies. Pair them with the best books by age guide at ${SITE_URL}/guides/best-books-for-babies-by-age.`,
  },
  {
    q: 'How do I take monthly baby photos at home?',
    a: `Use the baby photoshoot ideas at home guide at ${SITE_URL}/guides/baby-photoshoot-ideas-at-home and download free printable milestone cards at ${SITE_URL}/tools/milestone-cards.`,
  },
  {
    q: 'What are newborn dos and don’ts on Yarn Trails?',
    a: `The newborn safety guide at ${SITE_URL}/guides/newborn-dos-and-donts covers sleep, feeding, bathing, and visitors. It is educational only — see the medical disclaimer and your pediatrician for personal advice.`,
  },
  {
    q: 'Where are DIY baby activities and a newborn essentials list?',
    a: `DIY and tummy-time ideas: ${SITE_URL}/guides/diy-baby-activities. Newborn must-haves: ${SITE_URL}/guides/newborn-essentials-checklist. First-year daily care: ${SITE_URL}/guides/baby-care-first-year. Tick gear on Shopping.`,
  },
  {
    q: 'Is milestone tracking the same as a baby album?',
    a: `Basic milestone tracking on My Baby is free forever. Yarn Trails Plus adds AI stories and a flip-book — see ${SITE_URL}/premium and the digital baby album guide at ${SITE_URL}/guides/digital-baby-album-guide.`,
  },
];
