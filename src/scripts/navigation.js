import { SCENE_COUNT, state } from './state.js';

/**
 * Minimal cinematic chapter navigation:
 * Back / Continue buttons, chapter counter, progress track, keyboard arrows.
 */
export function createNavigation({ onNavigate, getCanContinue }) {
  const navEl = document.getElementById('film-nav');
  const backBtn = document.getElementById('nav-back-btn');
  const nextBtn = document.getElementById('nav-next-btn');
  const nextLabel = document.getElementById('nav-next-label');
  const progressFill = document.getElementById('nav-progress-fill');
  const navNum = document.getElementById('nav-chapter-num');
  const headerCounter = document.getElementById('header-counter');
  const counterCurrent = document.getElementById('counter-current');

  function formatNum(n) {
    return String(n).padStart(2, '0');
  }

  function sync() {
    const idx = state.currentScene;

    // Intro hides bottom nav completely
    if (idx === 0) {
      navEl.hidden = true;
      headerCounter.hidden = true;
      return;
    }

    // Chapter 05: quiet minimal ending — hide Continue button completely, keep only subtle Back before fade
    navEl.hidden = false;
    headerCounter.hidden = false;

    const padded = formatNum(idx);
    navNum.textContent = padded;
    counterCurrent.textContent = padded;
    progressFill.style.transform = `scaleX(${Math.min(1, idx / SCENE_COUNT)})`;

    // Back button
    const canBack = idx > 1;
    backBtn.disabled = !canBack;
    backBtn.setAttribute('aria-disabled', String(!canBack));

    if (idx === 5) {
      nextBtn.style.visibility = 'hidden';
      nextBtn.disabled = true;
      nextBtn.setAttribute('aria-disabled', 'true');
      return;
    }

    nextBtn.style.visibility = 'visible';
    const allowNext = typeof getCanContinue === 'function' ? getCanContinue(idx) : true;
    nextBtn.disabled = !allowNext;
    nextBtn.setAttribute('aria-disabled', String(!allowNext));

    if (idx === 4 && !allowNext) {
      nextLabel.textContent = 'Continue';
    } else if (idx === 4 && allowNext) {
      nextLabel.textContent = 'One last thing';
    } else {
      nextLabel.textContent = 'Continue';
    }
  }

  const handleBack = () => {
    if (state.isTransitioning || state.currentScene <= 1) return;
    onNavigate(state.currentScene - 1);
  };

  const handleNext = () => {
    if (state.isTransitioning) return;
    if (state.currentScene >= 1 && state.currentScene < SCENE_COUNT) {
      const allowNext = typeof getCanContinue === 'function' ? getCanContinue(state.currentScene) : true;
      if (!allowNext) return;
      onNavigate(state.currentScene + 1);
    }
  };

  const handleKeydown = (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tag = document.activeElement ? document.activeElement.tagName : '';
    const isInputLike = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
    if (isInputLike) return;

    if (e.key === 'ArrowRight') {
      if (state.currentScene === 0) return;
      e.preventDefault();
      handleNext();
    } else if (e.key === 'ArrowLeft') {
      if (state.currentScene <= 1) return;
      e.preventDefault();
      handleBack();
    }
  };

  backBtn.addEventListener('click', handleBack);
  nextBtn.addEventListener('click', handleNext);
  window.addEventListener('keydown', handleKeydown);

  return {
    sync,
    element: navEl,
    destroy() {
      backBtn.removeEventListener('click', handleBack);
      nextBtn.removeEventListener('click', handleNext);
      window.removeEventListener('keydown', handleKeydown);
    },
  };
}
