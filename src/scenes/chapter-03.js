import gsap from 'gsap';
import { createTimelineBag, dur, EASE_FILM, EASE_SILK, revealItems } from '../scripts/animations.js';
import { announce } from '../scripts/announcer.js';
import { state } from '../scripts/state.js';

const COUNTDOWN_STEPS = [
  { value: '3', caption: 'Quiet the noise.', preset: 'ch3Count3', pulse: 0.42 },
  { value: '2', caption: 'Leave the rush behind.', preset: 'ch3Count2', pulse: 0.58 },
  { value: '1', caption: 'Keep what feels real.', preset: 'ch3Count1', pulse: 0.78 },
  { value: '0', caption: '', preset: 'ch3Zero', pulse: 1.05 },
];

/**
 * CHAPTER 03 — A NEW BEGINNING ("Happy New Year")
 * Dramatic 3D Liquid Chrome 3-2-1-0 countdown sequence leading to an understated reveal.
 */
export function createChapter03({ el, chrome, onStateChange }) {
  const bag = createTimelineBag();
  const countdownStage = el.querySelector('#countdown-stage');
  const digitEl = el.querySelector('#countdown-digit');
  const captionEl = el.querySelector('#countdown-caption');
  const revealStage = el.querySelector('#ch3-reveal-stage');
  const revealAnims = el.querySelectorAll('.ch3-final-anim');
  const hairline = el.querySelector('.ch3-hairline');
  const titleEl = el.querySelector('#ch3-title');
  const replayBtn = el.querySelector('#replay-countdown-btn');

  function showCelebration(instant = false) {
    state.ch3CountdownDone = true;
    document.body.classList.add('is-celebrating');
    chrome.transitionTo('ch3Zero', instant ? 0.5 : 1.5, 'power3.out');
    if (!instant) chrome.pulse(1.0, 2.4);

    countdownStage.hidden = true;
    revealStage.hidden = false;

    gsap.set(revealAnims, { opacity: 0, y: state.reducedMotion ? 0 : 20 });
    gsap.set(hairline, { scaleX: 0, opacity: 0.9 });

    const tl = gsap.timeline();
    bag.add(tl);

    revealItems(tl, revealAnims, {
      duration: instant ? 0.45 : 1.15,
      stagger: 0.16,
      y: 22,
      position: 0.08,
    });
    tl.to(hairline, { scaleX: 1, duration: dur(1.0), ease: EASE_FILM }, 0.35);

    announce('Happy New Year, Savi.');
    if (titleEl) titleEl.focus({ preventScroll: true });
    if (typeof onStateChange === 'function') onStateChange();
  }

  function runCountdown() {
    bag.clear();
    state.ch3CountdownDone = false;
    document.body.classList.remove('is-celebrating');
    if (typeof onStateChange === 'function') onStateChange();

    if (state.reducedMotion) {
      showCelebration(true);
      return;
    }

    countdownStage.hidden = false;
    revealStage.hidden = true;

    const tl = gsap.timeline();
    bag.add(tl);

    COUNTDOWN_STEPS.forEach((step, idx) => {
      const startAt = idx === 0 ? 0.15 : `+=0.18`;
      tl.call(
        () => {
          digitEl.textContent = step.value;
          digitEl.setAttribute('data-value', step.value);
          captionEl.textContent = step.caption;
          chrome.transitionTo(step.preset, idx === 3 ? 1.1 : 0.85, 'power3.out');
          chrome.pulse(step.pulse, idx === 3 ? 2.1 : 1.2);
          if (idx < 3) {
            announce(step.value);
          }
        },
        null,
        startAt
      )
        .fromTo(
          digitEl,
          { opacity: 0, scale: 0.86, y: 18, backgroundPosition: '0% 20%' },
          {
            opacity: 1,
            scale: 1,
            y: 0,
            backgroundPosition: '85% 65%',
            duration: 0.62,
            ease: EASE_FILM,
          }
        )
        .fromTo(
          captionEl,
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.52, ease: EASE_SILK },
          '<0.08'
        )
        .to({}, { duration: idx === 3 ? 0.45 : 0.58 }) // deliberate cinematic hold
        .to(
          [digitEl, captionEl],
          {
            opacity: 0,
            scale: idx === 3 ? 1.14 : 1.04,
            duration: idx === 3 ? 0.55 : 0.34,
            ease: 'power2.in',
          }
        );
    });

    tl.call(() => showCelebration(false));
  }

  const handleReplay = () => runCountdown();
  if (replayBtn) {
    replayBtn.addEventListener('click', handleReplay);
  }

  return {
    el,
    enter() {
      if (state.ch3CountdownDone) {
        showCelebration(true);
      } else {
        runCountdown();
      }
    },
    exit() {
      bag.clear();
      document.body.classList.remove('is-celebrating');
    },
    canContinue() {
      return state.ch3CountdownDone;
    },
    destroy() {
      bag.clear();
      if (replayBtn) replayBtn.removeEventListener('click', handleReplay);
    },
  };
}
