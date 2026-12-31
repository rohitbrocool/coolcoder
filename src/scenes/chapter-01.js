import gsap from 'gsap';
import { createTimelineBag, dur, EASE_FILM, revealItems } from '../scripts/animations.js';
import { state } from '../scripts/state.js';

/**
 * CHAPTER 01 — THE ARRIVAL ("For Savi")
 * Mysterious, minimal, editorial composition with deep midnight atmosphere.
 */
export function createChapter01({ el, chrome }) {
  const bag = createTimelineBag();
  const reveals = el.querySelectorAll('.ch1-reveal');
  const hairline = el.querySelector('.ch1-hairline');
  const heading = el.querySelector('#ch1-title');

  return {
    el,
    enter() {
      bag.clear();
      chrome.transitionTo('ch1', 1.6);

      gsap.set(reveals, { opacity: 0, y: state.reducedMotion ? 0 : 20 });
      gsap.set(hairline, { scaleX: 0, opacity: 0.9 });

      const tl = gsap.timeline();
      bag.add(tl);

      revealItems(tl, [reveals[0], reveals[1]], {
        duration: 1.05,
        stagger: 0.16,
        y: 22,
        position: 0.15,
      });

      tl.to(
        hairline,
        { scaleX: 1, duration: dur(0.95), ease: EASE_FILM },
        state.reducedMotion ? 0.1 : 0.65
      );

      revealItems(tl, [reveals[2], reveals[3], reveals[4]], {
        duration: 1.15,
        stagger: 0.24,
        y: 18,
        position: state.reducedMotion ? 0.18 : 0.85,
      });

      if (heading) {
        heading.focus({ preventScroll: true });
      }
    },
    exit() {
      bag.clear();
    },
    canContinue() {
      return true;
    },
    destroy() {
      bag.clear();
    },
  };
}
