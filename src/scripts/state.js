/**
 * Central application state shared across scenes and navigation.
 */
export const SCENE_COUNT = 5; // Chapters 1..5 (0 is Intro)

export const state = {
  currentScene: 0,
  isTransitioning: false,
  reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
  ch3CountdownDone: false,
  ch4LineIndex: 0,
  ch4CoreRevealed: false,
  ch5Ended: false,
  introCompleted: false,
};

const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
if (typeof motionQuery.addEventListener === 'function') {
  motionQuery.addEventListener('change', (e) => {
    state.reducedMotion = e.matches;
    document.documentElement.classList.toggle('reduced-motion', e.matches);
  });
}
document.documentElement.classList.toggle('reduced-motion', state.reducedMotion);

export const SCENE_META = {
  0: {
    bodyClass: 'scene-intro',
    title: 'For Savi — A New Year Experience',
    context: '31.12.2026',
    announce: 'Opening sequence for Savi.',
  },
  1: {
    bodyClass: 'scene-ch1',
    title: 'For Savi — Chapter 01',
    context: 'The Arrival',
    announce: 'Chapter 1 of 5: For Savi.',
  },
  2: {
    bodyClass: 'scene-ch2',
    title: 'Little Things — Chapter 02 | For Savi',
    context: 'The Unspoken',
    announce: 'Chapter 2 of 5: Little Things.',
  },
  3: {
    bodyClass: 'scene-ch3',
    title: 'Happy New Year — Chapter 03 | For Savi',
    context: 'A New Beginning',
    announce: 'Chapter 3 of 5: A New Beginning countdown.',
  },
  4: {
    bodyClass: 'scene-ch4',
    title: 'What I Never Said — Chapter 04 | For Savi',
    context: 'What I Never Said',
    announce: 'Chapter 4 of 5: What I Never Said.',
  },
  5: {
    bodyClass: 'scene-ch5',
    title: 'Maybe, Someday — Chapter 05 | For Savi',
    context: 'Maybe, Someday',
    announce: 'Chapter 5 of 5: Maybe, Someday.',
  },
};
