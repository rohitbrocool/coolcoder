/**
 * Centralized polite live-region announcer for screen readers.
 * Avoids noisy spam while cleanly announcing chapters, countdown zero, and hidden reveal.
 */
const liveEl = document.getElementById('live-announcer');
let announceTimer = null;

export function announce(message, delayMs = 120) {
  if (!liveEl || !message) return;
  if (announceTimer) {
    clearTimeout(announceTimer);
    announceTimer = null;
  }
  liveEl.textContent = '';
  announceTimer = setTimeout(() => {
    liveEl.textContent = message;
  }, delayMs);
}
