/**
 * Centre a card inside its sideways-scrolling track, without moving the page.
 *
 * `element.scrollIntoView()` scrolls every scrollable ancestor, the window
 * included, so a carousel centring its card on load or after a tick used to
 * drag the whole page down to it (the review's "opens partway down" and "jumps
 * after a tick"). This only scrolls the track. Plan item P1-4.
 *
 * @param {HTMLElement | null | undefined} element
 * @param {ScrollBehavior} [behavior]
 */
export function centerInTrack(element, behavior = 'smooth') {
  if (!element) return;
  let track = element.parentElement;
  while (track && track !== document.body) {
    const { overflowX } = getComputedStyle(track);
    if ((overflowX === 'auto' || overflowX === 'scroll') && track.scrollWidth > track.clientWidth) break;
    track = track.parentElement;
  }
  if (!track || track === document.body) return;
  const trackBox = track.getBoundingClientRect();
  const box = element.getBoundingClientRect();
  const offset = box.left - trackBox.left + track.scrollLeft;
  const target = offset - (track.clientWidth - box.width) / 2;
  const max = Math.max(0, track.scrollWidth - track.clientWidth);
  track.scrollTo({ left: Math.max(0, Math.min(target, max)), behavior });
}
