/**
 * The address's #… part as the page first loaded, before Supabase reads and
 * clears it. Imported first in main.jsx. Used to tell a parent what an email
 * link they opened did (src/utils/emailChange.js).
 */
export const INITIAL_HASH = typeof window === 'undefined' ? '' : window.location.hash;
