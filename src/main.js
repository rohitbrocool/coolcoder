import './styles/reset.css';
import './styles/typography.css';
import './styles/global.css';
import './styles/chapters.css';
import './styles/responsive.css';

import { ChromeEngine } from './scripts/chrome-engine.js';
import { createNavigation } from './scripts/navigation.js';
import { createSceneManager } from './scripts/scene-manager.js';

import { createIntroScene } from './scenes/intro.js';
import { createChapter01 } from './scenes/chapter-01.js';
import { createChapter02 } from './scenes/chapter-02.js';
import { createChapter03 } from './scenes/chapter-03.js';
import { createChapter04 } from './scenes/chapter-04.js';
import { createChapter05 } from './scenes/chapter-05.js';

function bootstrap() {
  const canvas = document.getElementById('chrome-canvas');
  const fallback = document.getElementById('chrome-fallback');
  const headerEl = document.getElementById('film-header');
  const navEl = document.getElementById('film-nav');
  const skipIntroBtn = document.getElementById('skip-intro-btn');

  const chrome = new ChromeEngine(canvas, fallback);

  let manager = null;
  let navigation = null;
  const scenes = [];

  const refreshNav = () => {
    if (navigation) navigation.sync();
  };

  scenes.push(
    createIntroScene({
      el: document.getElementById('scene-intro'),
      chrome,
      onBegin: () => manager.showScene(1),
    }),
    createChapter01({
      el: document.getElementById('scene-ch1'),
      chrome,
    }),
    createChapter02({
      el: document.getElementById('scene-ch2'),
      chrome,
    }),
    createChapter03({
      el: document.getElementById('scene-ch3'),
      chrome,
      onStateChange: refreshNav,
    }),
    createChapter04({
      el: document.getElementById('scene-ch4'),
      chrome,
      onStateChange: refreshNav,
    }),
    createChapter05({
      el: document.getElementById('scene-ch5'),
      chrome,
      headerEl,
      navEl,
    })
  );

  navigation = createNavigation({
    onNavigate: (targetIdx) => manager.showScene(targetIdx),
    getCanContinue: (idx) => {
      const scene = scenes[idx];
      return scene && typeof scene.canContinue === 'function' ? scene.canContinue() : true;
    },
  });

  manager = createSceneManager({ scenes, navigation });

  if (skipIntroBtn) {
    skipIntroBtn.addEventListener('click', () => {
      manager.showScene(1);
    });
  }

  // Launch straight into Intro without any preloader or fake loading screen
  manager.showScene(0, { immediate: true });

  // Clean GPU disposal on unload
  window.addEventListener('beforeunload', () => {
    scenes.forEach((s) => s.destroy && s.destroy());
    navigation.destroy();
    chrome.dispose();
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
