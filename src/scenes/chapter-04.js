import gsap from 'gsap';
import { createTimelineBag, dur, EASE_FILM, EASE_SILK } from '../scripts/animations.js';
import { announce } from '../scripts/announcer.js';
import { state } from '../scripts/state.js';

/**
 * CHAPTER 04 — WHAT I NEVER SAID
 * Emotional centre: cinematic timed sentences followed by an interactive
 * Liquid Chrome sculptural reveal that transforms lighting and unveils the hidden message.
 */
export function createChapter04({ el, chrome, onStateChange }) {
  const bag = createTimelineBag();
  const lines = Array.from(el.querySelectorAll('.ch4-line'));
  const pips = Array.from(el.querySelectorAll('.ch4-pip'));
  const cadenceBar = el.querySelector('#ch4-cadence-bar');
  const nextLineBtn = el.querySelector('#ch4-next-line-btn');
  const sequenceEl = el.querySelector('#ch4-sequence');
  const coreWrap = el.querySelector('#ch4-core-wrap');
  const coreTrigger = el.querySelector('#chrome-core-trigger');
  const hiddenMessage = el.querySelector('#ch4-hidden-message');
  const srTitle = el.querySelector('#ch4-sr-title');

  let activeIndex = 0;
  let autoTimer = null;

  function clearAutoTimer() {
    if (autoTimer) {
      window.clearTimeout(autoTimer);
      autoTimer = null;
    }
  }

  function updatePips(index) {
    pips.forEach((pip, i) => {
      pip.classList.toggle('is-active', i === index);
      pip.classList.toggle('is-done', i < index);
    });
  }

  function showCoreTrigger() {
    clearAutoTimer();
    chrome.transitionTo('ch4CoreReady', 1.4, 'power3.inOut');

    const tl = gsap.timeline();
    bag.add(tl);

    tl.to([sequenceEl, cadenceBar], {
      opacity: 0,
      y: state.reducedMotion ? 0 : -12,
      duration: dur(0.65),
      ease: 'power2.inOut',
      onComplete: () => {
        sequenceEl.hidden = true;
        cadenceBar.hidden = true;
        coreWrap.hidden = false;
        gsap.fromTo(
          coreWrap,
          { opacity: 0, scale: state.reducedMotion ? 1 : 0.9 },
          {
            opacity: 1,
            scale: 1,
            duration: dur(1.0),
            ease: EASE_FILM,
            onComplete: () => {
              if (coreTrigger) coreTrigger.focus({ preventScroll: true });
            },
          }
        );
        announce('Tap the glowing chrome circle to reveal a hidden message.');
      },
    });
  }

  function showLine(index) {
    activeIndex = index;
    state.ch4LineIndex = index;
    updatePips(index);

    lines.forEach((line, i) => {
      gsap.killTweensOf(line);
      if (i === index) {
        line.classList.add('is-visible');
        gsap.fromTo(
          line,
          { opacity: 0, y: state.reducedMotion ? 0 : 18 },
          { opacity: 1, y: 0, duration: dur(0.95), ease: EASE_FILM }
        );
      } else {
        line.classList.remove('is-visible');
        gsap.to(line, {
          opacity: 0,
          y: state.reducedMotion ? 0 : -12,
          duration: dur(0.45),
          ease: 'power2.in',
        });
      }
    });

    if (nextLineBtn) {
      nextLineBtn.textContent = index === lines.length - 1 ? 'Continue reading' : 'Next thought';
    }

    clearAutoTimer();
    // Gentle automatic film cadence (user can also tap Next thought anytime)
    const holdMs = state.reducedMotion ? 4800 : index === 0 ? 3200 : 3000;
    autoTimer = window.setTimeout(() => {
      if (activeIndex < lines.length - 1) {
        showLine(activeIndex + 1);
      } else if (!state.ch4CoreRevealed) {
        showCoreTrigger();
      }
    }, holdMs);
  }

  function revealHiddenMessage(instant = false) {
    clearAutoTimer();
    state.ch4CoreRevealed = true;
    document.body.classList.add('is-revealed');
    if (coreTrigger) coreTrigger.setAttribute('aria-expanded', 'true');

    // Unexpected smooth metallic transformation + warm champagne lighting shift
    chrome.pulse(1.15, 2.3);
    chrome.transitionTo('ch4Revealed', instant ? 0.45 : 1.75, 'power3.out');

    sequenceEl.hidden = true;
    cadenceBar.hidden = true;

    const finishReveal = () => {
      coreWrap.hidden = true;
      hiddenMessage.hidden = false;
      const parts = hiddenMessage.children;
      gsap.fromTo(
        parts,
        { opacity: 0, y: state.reducedMotion ? 0 : 18 },
        {
          opacity: 1,
          y: 0,
          duration: instant ? 0.35 : dur(1.05),
          stagger: state.reducedMotion ? 0.05 : 0.24,
          ease: EASE_SILK,
          clearProps: 'transform',
        }
      );
      announce(
        'Honestly, Savi. Tum mere liye sirf ek achhi dost se thoda zyada meaning rakhti ho.'
      );
      if (typeof onStateChange === 'function') onStateChange();
    };

    if (instant || coreWrap.hidden) {
      finishReveal();
      return;
    }

    gsap.to(coreWrap, {
      opacity: 0,
      scale: state.reducedMotion ? 1 : 1.18,
      duration: dur(0.55),
      ease: 'power2.in',
      onComplete: finishReveal,
    });
  }

  const handleNextLine = () => {
    if (activeIndex < lines.length - 1) {
      showLine(activeIndex + 1);
    } else {
      showCoreTrigger();
    }
  };

  const handleCoreTap = () => {
    if (!state.ch4CoreRevealed) {
      revealHiddenMessage(false);
    }
  };

  if (nextLineBtn) nextLineBtn.addEventListener('click', handleNextLine);
  if (coreTrigger) coreTrigger.addEventListener('click', handleCoreTap);

  return {
    el,
    enter() {
      bag.clear();
      clearAutoTimer();

      if (state.ch4CoreRevealed) {
        revealHiddenMessage(true);
        if (srTitle) srTitle.focus({ preventScroll: true });
        return;
      }

      document.body.classList.remove('is-revealed');
      chrome.transitionTo('ch4Idle', 1.6);

      sequenceEl.hidden = false;
      cadenceBar.hidden = false;
      coreWrap.hidden = true;
      hiddenMessage.hidden = true;
      gsap.set([sequenceEl, cadenceBar], { opacity: 1, y: 0 });
      if (coreTrigger) coreTrigger.setAttribute('aria-expanded', 'false');

      showLine(0);
      if (srTitle) srTitle.focus({ preventScroll: true });
    },
    exit() {
      bag.clear();
      clearAutoTimer();
      document.body.classList.remove('is-revealed');
    },
    canContinue() {
      return state.ch4CoreRevealed;
    },
    destroy() {
      bag.clear();
      clearAutoTimer();
      if (nextLineBtn) nextLineBtn.removeEventListener('click', handleNextLine);
      if (coreTrigger) coreTrigger.removeEventListener('click', handleCoreTap);
    },
  };
}
