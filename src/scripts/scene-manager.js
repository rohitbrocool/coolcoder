import { announce } from './announcer.js';
import { SCENE_META, state } from './state.js';
import { runTransition } from './transitions.js';

/**
 * Orchestrates scene lifecycle, DOM visibility, body atmospheric classes,
 * document title updates, and safe non-overlapping transitions.
 */
export function createSceneManager({ scenes, navigation }) {
  const headerContext = document.getElementById('header-context');
  const skipIntroBtn = document.getElementById('skip-intro-btn');
  const headerEl = document.getElementById('film-header');

  function applySceneChrome(targetIdx) {
    const meta = SCENE_META[targetIdx];
    if (!meta) return;

    // Update evolving atmosphere body class
    document.body.classList.remove(
      'scene-intro',
      'scene-ch1',
      'scene-ch2',
      'scene-ch3',
      'scene-ch4',
      'scene-ch5',
      'is-celebrating',
      'is-revealed'
    );
    document.body.classList.add(meta.bodyClass);

    // Update browser title & header context
    document.title = meta.title;
    if (headerContext) headerContext.textContent = meta.context;
    if (skipIntroBtn) skipIntroBtn.hidden = targetIdx !== 0;

    // Restore header opacity if coming back from Chapter 5
    if (headerEl && targetIdx !== 5) {
      headerEl.style.opacity = '';
    }
  }

  function showScene(targetIdx, { immediate = false } = {}) {
    if (targetIdx < 0 || targetIdx >= scenes.length) return;
    if (!immediate && (state.isTransitioning || targetIdx === state.currentScene)) return;

    const fromIdx = state.currentScene;

    if (immediate) {
      scenes.forEach((scene, i) => {
        scene.el.hidden = i !== targetIdx;
        scene.el.classList.toggle('is-active', i === targetIdx);
      });
      state.currentScene = targetIdx;
      applySceneChrome(targetIdx);
      navigation.sync();
      scenes[targetIdx].enter();
      return;
    }

    state.isTransitioning = true;
    const prevScene = scenes[fromIdx];
    const nextScene = scenes[targetIdx];

    runTransition({
      from: fromIdx,
      to: targetIdx,
      onSwap: () => {
        if (prevScene) {
          prevScene.exit();
          prevScene.el.hidden = true;
          prevScene.el.classList.remove('is-active');
        }

        state.currentScene = targetIdx;
        nextScene.el.hidden = false;
        nextScene.el.classList.add('is-active');
        window.scrollTo({ top: 0, behavior: 'auto' });

        applySceneChrome(targetIdx);
        navigation.sync();
        nextScene.enter();

        const meta = SCENE_META[targetIdx];
        if (meta && meta.announce && targetIdx !== 3 && targetIdx !== 5) {
          announce(meta.announce);
        }
      },
      onDone: () => {
        state.isTransitioning = false;
        navigation.sync();
      },
    });
  }

  return {
    showScene,
  };
}
