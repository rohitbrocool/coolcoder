import gsap from 'gsap';
import { createTimelineBag, dur, EASE_FILM, EASE_SILK } from '../scripts/animations.js';
import { announce } from '../scripts/announcer.js';
import { state } from '../scripts/state.js';

/**
 * CHAPTER 05 — MAYBE, SOMEDAY
 * Minimal quiet ending: one short line, quiet pause, gradual dimming into midnight darkness.
 * No farewell paragraph, no final question, no extra button or restart prompt.
 */
export function createChapter05({ el, chrome, headerEl, navEl }) {
  const bag = createTimelineBag();
  const eyebrow = el.querySelector('.ch5-eyebrow');
  const finalLine = el.querySelector('#ch5-final-line');
  const signoff = el.querySelector('#ch5-signoff');
  const darkness = el.querySelector('#ch5-darkness');
  const srTitle = el.querySelector('#ch5-sr-title');

  return {
    el,
    enter() {
      bag.clear();
      state.ch5Ended = false;

      chrome.transitionTo('ch5', 2.0);
      gsap.set(eyebrow, { opacity: 0, y: state.reducedMotion ? 0 : 12 });
      gsap.set(finalLine, { opacity: 0, y: state.reducedMotion ? 0 : 18 });
      gsap.set(signoff, { opacity: 0, y: state.reducedMotion ? 0 : 12 });
      gsap.set(darkness, { opacity: 0 });

      const tl = gsap.timeline();
      bag.add(tl);

      tl.to(eyebrow, { opacity: 1, y: 0, duration: dur(1.0), ease: EASE_SILK }, 0.3)
        .to(finalLine, { opacity: 1, y: 0, duration: dur(1.4), ease: EASE_FILM }, 0.75)
        .to(signoff, { opacity: 0.9, y: 0, duration: dur(1.1), ease: EASE_SILK }, 2.1);

      announce('Shayad ek din... jo abhi kaha nahi, woh khud samajh aa jayega. Happy New Year, Savi.');

      if (srTitle) srTitle.focus({ preventScroll: true });

      // Respect reduced motion: leave the message serenely readable without fading to black
      if (state.reducedMotion) {
        return;
      }

      // Quiet pause, then gradual reduction of lighting and chrome reflections dissolving into darkness
      tl.to(
        [headerEl, navEl],
        {
          opacity: 0,
          duration: 2.2,
          ease: 'power2.inOut',
          onComplete: () => {
            if (navEl) navEl.hidden = true;
          },
        },
        7.0
      )
        .call(() => chrome.transitionTo('darkness', 5.2, 'power2.inOut'), null, 7.2)
        .to(eyebrow, { opacity: 0, duration: 2.4, ease: 'power2.inOut' }, 7.2)
        .to(darkness, { opacity: 0.92, duration: 5.0, ease: 'power2.inOut' }, 8.0)
        .to([finalLine, signoff], { opacity: 0, duration: 2.6, ease: 'power2.inOut' }, 10.6)
        .to(
          darkness,
          {
            opacity: 1,
            duration: 1.6,
            ease: 'power2.out',
            onComplete: () => {
              state.ch5Ended = true;
            },
          },
          11.4
        );
    },
    exit() {
      bag.clear();
      gsap.set(darkness, { opacity: 0 });
      if (headerEl) gsap.set(headerEl, { opacity: 1 });
      if (navEl) gsap.set(navEl, { opacity: 1 });
    },
    canContinue() {
      return false;
    },
    destroy() {
      bag.clear();
    },
  };
}
