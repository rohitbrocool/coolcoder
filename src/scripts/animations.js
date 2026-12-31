import gsap from 'gsap';
import { state } from './state.js';

/**
 * GSAP helper utilities designed for safe cancellation and reduced-motion fidelity.
 */
export const EASE_SILK = 'power3.out';
export const EASE_FILM = 'expo.out';
export const EASE_IN_OUT = 'power2.inOut';

export function dur(seconds) {
  return state.reducedMotion ? Math.min(0.28, seconds * 0.25) : seconds;
}

/**
 * Creates a cancellable timeline registry so rapid navigation never leaves overlapping tweens.
 */
export function createTimelineBag() {
  const timelines = new Set();
  const timers = new Set();

  return {
    add(tl) {
      timelines.add(tl);
      return tl;
    },
    timeout(fn, ms) {
      const id = window.setTimeout(() => {
        timers.delete(id);
        fn();
      }, ms);
      timers.add(id);
      return id;
    },
    clear() {
      for (const tl of timelines) {
        if (tl && typeof tl.kill === 'function') {
          tl.kill();
        }
      }
      timelines.clear();
      for (const id of timers) {
        window.clearTimeout(id);
      }
      timers.clear();
    },
  };
}

/**
 * Safe stagger reveal that respects reduced-motion by omitting large spatial travel.
 */
export function revealItems(tl, targets, options = {}) {
  const {
    y = 22,
    duration = 1.05,
    stagger = 0.14,
    ease = EASE_FILM,
    position = undefined,
    fromOpacity = 0,
  } = options;

  const shiftY = state.reducedMotion ? 0 : y;

  return tl.fromTo(
    targets,
    { opacity: fromOpacity, y: shiftY },
    {
      opacity: 1,
      y: 0,
      duration: dur(duration),
      stagger: state.reducedMotion ? 0.04 : stagger,
      ease,
      clearProps: 'transform',
    },
    position
  );
}

export function killElements(targets) {
  gsap.killTweensOf(targets);
}
