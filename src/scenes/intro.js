import gsap from 'gsap';
import { createTimelineBag, dur, EASE_FILM, EASE_SILK } from '../scripts/animations.js';
import { state } from '../scripts/state.js';

/**
 * INTRO — THE ARRIVAL (~3.6s cinematic sequence)
 * Name "SAVI" is present from frame 0, then revealed as the Liquid Chrome sculpts into light.
 */
export function createIntroScene({ el, chrome, onBegin }) {
  const bag = createTimelineBag();
  const eyebrow = el.querySelector('.intro-eyebrow');
  const letters = el.querySelectorAll('.intro-name__letter');
  const whisper = el.querySelector('.intro-whisper');
  const actions = el.querySelector('.intro-actions');
  const beginBtn = el.querySelector('#begin-btn');

  const handleBegin = () => onBegin();
  if (beginBtn) {
    beginBtn.addEventListener('click', handleBegin);
  }

  return {
    el,
    enter() {
      bag.clear();
      // Reset elements so re-entering behaves cleanly
      gsap.set(eyebrow, { opacity: 0, y: state.reducedMotion ? 0 : 10 });
      gsap.set(letters, { opacity: 0.14, y: state.reducedMotion ? 0 : 12 });
      gsap.set(whisper, { opacity: 0, y: state.reducedMotion ? 0 : 14 });
      gsap.set(actions, { opacity: 0, y: state.reducedMotion ? 0 : 16 });

      // Slowly awaken Liquid Chrome from darkness
      chrome.revealIntro(state.reducedMotion ? 0.5 : 2.8);

      const tl = gsap.timeline({
        onComplete: () => {
          state.introCompleted = true;
        },
      });
      bag.add(tl);

      if (state.reducedMotion) {
        tl.to(eyebrow, { opacity: 1, duration: 0.35 })
          .to(letters, { opacity: 1, duration: 0.4, stagger: 0.04 }, '-=0.2')
          .to(whisper, { opacity: 1, duration: 0.35 }, '-=0.1')
          .to(actions, { opacity: 1, duration: 0.35 }, '-=0.1');
        return;
      }

      // Film-paced 3.6s opening arrival
      tl.to(eyebrow, { opacity: 1, y: 0, duration: 1.0, ease: EASE_SILK }, 0.45)
        .to(
          letters,
          {
            opacity: 1,
            y: 0,
            duration: 1.35,
            stagger: 0.12,
            ease: EASE_FILM,
          },
          0.95
        )
        .call(() => chrome.pulse(0.28, 2.0), null, 1.35)
        .to(whisper, { opacity: 1, y: 0, duration: 1.1, ease: EASE_SILK }, 2.15)
        .to(actions, { opacity: 1, y: 0, duration: 1.0, ease: EASE_SILK }, 2.75);
    },
    exit() {
      bag.clear();
    },
    canContinue() {
      return true;
    },
    destroy() {
      bag.clear();
      if (beginBtn) beginBtn.removeEventListener('click', handleBegin);
    },
  };
}
