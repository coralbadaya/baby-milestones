/** The languages a family member can be invited to record in. */
export const VOICE_LANGUAGES = [
  { value: 'hi', label: 'हिन्दी', english: 'Hindi' },
  { value: 'en', label: 'English', english: 'English' },
  { value: 'ta', label: 'தமிழ்', english: 'Tamil' },
  { value: 'te', label: 'తెలుగు', english: 'Telugu' },
];

/** "हिन्दी" for 'hi'; the code itself for one not in the list. */
export function voiceLanguageName(code) {
  return VOICE_LANGUAGES.find((item) => item.value === code)?.label || code || '';
}
