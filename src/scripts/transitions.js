import gsap from 'gsap';
import { dur, EASE_FILM, EASE_IN_OUT } from './animations.js';
import { state } from './state.js';

const veil = document.getElementById('transition-veil');
const veilSheet = veil ? veil.querySelector('.transition-veil__sheet') : null;
const veilEdge = veil ? veil.querySelector('.transition-veil__edge') : null;
const lightSweep = document.getElementById('light-sweep');

let activeTransition = null;

export function cancelActiveTransition() {
  if (activeTransition) {
    activeTransition.kill();
    activeTransition = null;
  }
  if (veil) {
    veil.style.visibility = 'hidden';
  }
  if (veilSheet) gsap.set(veilSheet, { clipPath: 'inset(0 100% 0 0)' });
  if (veilEdge) gsap.set(veilEdge, { xPercent: -120 });
  if (lightSweep) gsap.set(lightSweep, { opacity: 0, xPercent: -115 });
}

/**
 * Runs chapter-specific transition choreography between outgoing and incoming scenes.
 * Safely calls `onSwap()` at the visual midpoint.
 */
export function runTransition({ from, to, onSwap, onDone }) {
  cancelActiveTransition();

  if (state.reducedMotion) {
    onSwap();
    const tl = gsap.timeline({ onComplete: onDone });
    activeTransition = tl;
    tl.fromTo(
      document.getElementById('stage'),
      { opacity: 0.45 },
      { opacity: 1, duration: 0.28, ease: 'power1.out' }
    );
    return tl;
  }

  // Chapter 1 -> Chapter 2: Liquid Chrome masking wipe
  if ((from === 1 && to === 2) || (from === 2 && to === 1)) {
    const forward = to > from;
    const tl = gsap.timeline({
      onComplete: () => {
        veil.style.visibility = 'hidden';
        activeTransition = null;
        if (onDone) onDone();
      },
    });
    activeTransition = tl;

    veil.style.visibility = 'visible';
    gsap.set(veilSheet, {
      clipPath: forward ? 'inset(0 100% 0 0)' : 'inset(0 0 0 100%)',
    });
    gsap.set(veilEdge, {
      x: forward ? '-30vw' : '110vw',
    });

    tl.to(veilSheet, {
      clipPath: 'inset(0 0% 0 0%)',
      duration: dur(0.58),
      ease: EASE_IN_OUT,
    })
      .to(
        veilEdge,
        {
          x: forward ? '115vw' : '-35vw',
          duration: dur(0.98),
          ease: EASE_IN_OUT,
        },
        0
      )
      .call(onSwap, null, dur(0.58))
      .to(veilSheet, {
        clipPath: forward ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)',
        duration: dur(0.56),
        ease: EASE_FILM,
      });

    return tl;
  }

  // Chapter 2 -> Chapter 3: Elegant cinematic light sweep
  if (from === 2 && to === 3) {
    const tl = gsap.timeline({
      onComplete: () => {
        activeTransition = null;
        if (onDone) onDone();
      },
    });
    activeTransition = tl;

    gsap.set(lightSweep, { opacity: 0, x: '-115vw', skewX: -18 });
    tl.to(lightSweep, {
      opacity: 1,
      x: '125vw',
      duration: dur(1.1),
      ease: 'power2.inOut',
    })
      .call(onSwap, null, dur(0.46))
      .to(lightSweep, { opacity: 0, duration: 0.25 }, '-=0.25');

    return tl;
  }

  // Default (Intro->1, 3->4, 4->5, back transitions): silky cinematic cross-fade
  const tl = gsap.timeline({
    onComplete: () => {
      activeTransition = null;
      if (onDone) onDone();
    },
  });
  activeTransition = tl;

  const fromEl = document.querySelector(`.scene[data-scene="${from}"]`);
  const fadeOutDuration = to === 5 ? 0.85 : 0.45;

  if (fromEl) {
    tl.to(fromEl, {
      opacity: 0,
      duration: dur(fadeOutDuration),
      ease: 'power2.inOut',
    });
  }

  tl.call(() => {
    if (fromEl) gsap.set(fromEl, { opacity: 1 });
    onSwap();
  });

  return tl;
}
