/**
 * Visible FAQs + FAQPage JSON-LD for high-traffic product routes.
 * Keys match ROUTES paths.
 */

import { ALBUM_NAME, BRAND_DESCRIPTION } from '../constants/brand.js';
import { ENTITLEMENT_LIMITS, PLUS_PROMO_ENDS_LABEL, PLUS_PROMO_OPEN } from '../constants/premium.js';

/** @type {Record<string, { title: string, faqs: { q: string, a: string }[] }>} */
export const PRODUCT_PAGE_FAQS = {
  '/baby/book': {
    title: `${ALBUM_NAME} — common questions`,
    faqs: [
      {
        q: `What is ${ALBUM_NAME}?`,
        a: `${ALBUM_NAME} is the baby album on Yarn Trails. It keeps the first year month by month: your photos, a story for each month, voice messages from family, and a flipbook you can share. The same year opens in the book studio at book.yarntrails.com, where it becomes a designed book.`,
      },
      {
        q: 'Is the Album free?',
        a: `It is free to start. Basic includes ${ENTITLEMENT_LIMITS.photosPerMonth} photos a month, ${ENTITLEMENT_LIMITS.storiesTotal} AI stories and a flipbook preview. Plus removes those limits.${PLUS_PROMO_OPEN ? ` Plus features are open to everyone through ${PLUS_PROMO_ENDS_LABEL}.` : ''}`,
      },
      {
        q: 'How do I turn the Album into a printed book?',
        a: 'Open Print in the Album and send the year to the book studio at book.yarntrails.com. Your months arrive as pages, with your photos and stories already in place. Pick a design, change anything, then print or download it.',
      },
      {
        q: 'Who can see my Album?',
        a: `Only you, unless you share it. A story reaches family when you send them its link, and Plus adds ${ENTITLEMENT_LIMITS.viewerSeats} viewer seats for grandparents or a partner.`,
      },
      {
        q: 'Is Yarn Trails a knitting or yarn shop?',
        a: `No. ${BRAND_DESCRIPTION}`,
      },
    ],
  },
  '/vaccination': {
    title: 'Baby vaccination tracker — common questions',
    faqs: [
      {
        q: 'Does Yarn Trails replace my baby’s vaccination card?',
        a: 'No. The tracker is an educational organizer so you can see what is typically due next and log doses you received. Your pediatrician’s clinic record remains the official document for school, travel, and medical care.',
      },
      {
        q: 'What is the vaccination tracker for India (IAP/UIP)?',
        a: 'Choose the India schedule in the app to align reminders with commonly used IAP/UIP-style visit ages. Read the India vaccination tracker guide at /guides/vaccination-tracker-india, then log doses here. Optional and private vaccines may differ — always follow the list your pediatrician gives you.',
      },
      {
        q: 'Can I use the CDC schedule instead of India?',
        a: 'Yes. Switch between India, CDC, or a custom list. Families abroad or with dual-country care often pick the schedule their clinician uses.',
      },
      {
        q: 'How do vaccine reminders work?',
        a: 'Set your baby’s birth date on Today/Home so due windows calculate correctly. Adjust the reminder window (days) in the toolbar; the banner shows vaccines coming due — not push notifications unless you add those later on mobile.',
      },
      {
        q: 'Can I export or print vaccination records?',
        a: 'Plus unlocks CSV, JSON, and print-friendly views from the toolbar. You can back up JSON and re-import on another device. Keep a copy for daycare and travel.',
      },
      {
        q: 'Is vaccination content on Yarn Trails medical advice?',
        a: 'No. We summarise schedules for convenience; we do not diagnose or prescribe. India queries belong on /guides/vaccination-tracker-india; how schedules are grouped globally is /guides/first-year-vaccination-schedule. Confirm every dose with your pediatrician.',
      },
    ],
  },
  '/shopping': {
    title: 'Baby essentials checklist — common questions',
    faqs: [
      {
        q: 'What is the Yarn Trails shopping checklist?',
        a: 'A month-aware list of curated baby essentials — gear, feeding, sleep, and care items filtered by your baby’s age range. Check items off as you buy; progress syncs when you are signed in.',
      },
      {
        q: 'How is this different from a generic newborn must-have list?',
        a: 'Items surface by month band so you are not buying a full nursery at once. Read the newborn essentials checklist at /guides/newborn-essentials-checklist for what actually matters in week one, then tick this page as you buy. The goal is investment pieces and fewer duplicates — not every trending gadget.',
      },
      {
        q: 'Recommended baby products for India vs US — does the list change?',
        a: 'The checklist focuses on categories (carrier, sleep, feeding) that apply across regions. Brands and voltage differ — use your pediatrician and local safety standards when choosing specific products.',
      },
      {
        q: 'Can I track shopping and milestones together?',
        a: 'Yes. My Baby holds milestones; Essentials includes this Shopping page and Travel. Progress shows how many milestone checks you have completed.',
      },
      {
        q: 'What is the Premium brand edit on Shopping?',
        a: 'Plus includes an editorial shortlist of higher-end nursery and sleep pieces we revisit each season. Basic checklist access stays free.',
      },
      {
        q: 'Where do I read about starting solids and feeding gear?',
        a: 'See /guides/starting-solids-guide and /guides/indian-baby-food-recipes, plus the newborn essentials checklist at /guides/newborn-essentials-checklist. Add feeding items as your clinician clears solids — often around six months.',
      },
    ],
  },
};

/** @param {string} pathname */
export function getProductPageFaqs(pathname) {
  return PRODUCT_PAGE_FAQS[pathname] ?? null;
}