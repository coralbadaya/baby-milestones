/**
 * Text colour for a category badge. The category colours (#F5A572 and friends)
 * are pastel accents: fine for icons and borders, too pale for text on their
 * own tint (about 2:1). Badges use the matching dark shade, each at least
 * 4.5:1 on its badge fill. Plan item P1-12.
 */
const INK = {
  '#F5A572': '#B03A22', // peach  5.4:1 on #FFF0E8
  '#7EB3E8': '#2F62C9', // sky    5.2:1 on #EEF5FF
  '#6B9BD1': '#2F62C9',
  '#A78BCA': '#6B4FC8', // lilac  5.3:1 on #F5F0FF
  '#E88A93': '#BF3A66', // rose   4.7:1 on #FFF0F3
  '#7BC88F': '#157A56', // mint   5.1:1 on #F0FFF4
};

export function badgeInk(color) {
  return INK[String(color || '').toUpperCase()] || color;
}
