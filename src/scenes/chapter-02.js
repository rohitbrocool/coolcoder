import gsap from 'gsap';
import { createTimelineBag, revealItems } from '../scripts/animations.js';
import { state } from '../scripts/state.js';

/**
 * CHAPTER 02 — THE UNSPOKEN ("Little Things")
 * Flowing asymmetric editorial passages celebrating Savi's warmth and personality.
 */
export function createChapter02({ el, chrome }) {
  const bag = createTimelineBag();
  const reveals = el.querySelectorAll('.ch2-reveal');
  const heading = el.querySelector('#ch2-title');

  return {
    el,
    enter() {
      bag.clear();
      chrome.transitionTo('ch2', 1.7);

      gsap.set(reveals, { opacity: 0, y: state.reducedMotion ? 0 : 20 });

      const tl = gsap.timeline();
      bag.add(tl);

      revealItems(tl, [reveals[0], reveals[1]], {
        duration: 0.95,
        stagger: 0.14,
        y: 18,
        position: 0.15,
      });

      revealItems(tl, [reveals[2], reveals[3], reveals[4]], {
        duration: 1.15,
        stagger: 0.34,
        y: 24,
        position: state.reducedMotion ? 0.2 : 0.65,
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
