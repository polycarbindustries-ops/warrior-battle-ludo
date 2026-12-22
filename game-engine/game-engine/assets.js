/**
 * Warrior Battle Ludo — Centralized Asset Manager + 4D FX + Force Token/Crown Injector
 */
(function (global) {
  const ASSET_PATHS = {
    warriors: {
      red: 'assets/characters/1797933873519.png',
      green: 'assets/characters/green-warrior.png',
      yellow: 'assets/characters/yellow-warrior.png',
      blue: 'assets/characters/blue-warrior.png'
    },
    crowns: {
      golden: 'assets/characters/golden-crown.png'
    }
  };

  function inject4DStyles() {
    if (document.getElementById('wbl-4d-fx')) return;
    const style = document.createElement('style');
    style.id = 'wbl-4d-fx';
    style.textContent = `
      @keyframes wbl4DCrownFloat {
        0%, 100% { transform: perspective(600px) rotateY(-10deg) translateY(0px) scale(1); filter: drop-shadow(0 6px 12px rgba(251,191,36,0.75)); }
        50% { transform: perspective(600px) rotateY(10deg) translateY(-5px) scale(1.06); filter: drop-shadow(0 12px 18px rgba(253,224,71,0.95)); }
      }
      @keyframes wbl4DWarriorIdle {
        0%, 100% { transform: translateY(0px) scale(1); filter: drop-shadow(0 3px 5px rgba(0,0,0,0.55)); }
        50% { transform: translateY(-2px) scale(1.04); filter: drop-shadow(0 6px 9px rgba(0,0,0,0.75)); }
      }
      img[src*="golden-crown"], #wbl-crown-img, .wbl-live-crown {
        animation: wbl4DCrownFloat 3s ease-in-out infinite !important;
        will-change: transform, filter;
      }
      img[src*="characters/"], .wbl-live-warrior {
        animation: wbl4DWarriorIdle 2.3s ease-in-out infinite;
        object-fit: contain !important;
        will-change: transform;
      }
    `;
    document.head.appendChild(style);
  }

  function detectColor(el) {
    const info = (
      (el.className || '') + ' ' +
      (el.id || '') + ' ' +
      (el.getAttribute('data-color') || '') + ' ' +
      (el.getAttribute('alt') || '') + ' ' +
      (el.getAttribute('src') || '')
    ).toLowerCase();
    if (info.includes('red')) return 'red';
    if (info.includes('green')) return 'green';
    if (info.includes('yellow')) return 'yellow';
    if (info.includes('blue')) return 'blue';
    return null;
  }

  function upgradeElementToPNG(el) {
    if (!el || el.dataset.wblUpgraded === '1') return;
    const isImg = el.tagName === 'IMG';
    const info = ((el.className || '') + ' ' + (el.id || '') + ' ' + (el.getAttribute('alt') || '')).toLowerCase();

    // Crown replacement
    if (info.includes('crown') || info.includes('royal') || el.id === 'wbl-crown-img') {
      if (isImg) {
        if (!el.src.includes('golden-crown.png')) el.src = ASSET_PATHS.crowns.golden;
      } else {
        el.innerHTML = `<img src="${ASSET_PATHS.crowns.golden}" class="wbl-live-crown" style="width:100%;height:100%;object-fit:contain;" alt=""/>`;
      }
      el.dataset.wblUpgraded = '1';
      return;
    }

    // Warrior token replacement
    if (el.classList.contains('token') || el.classList.contains('warrior') || el.hasAttribute('data-color')) {
      const c = detectColor(el);
      if (c && ASSET_PATHS.warriors[c]) {
        if (isImg) {
          if (!el.src.includes(ASSET_PATHS.warriors[c])) el.src = ASSET_PATHS.warriors[c];
        } else {
          el.innerHTML = `<img src="${ASSET_PATHS.warriors[c]}" class="wbl-live-warrior" style="width:100%;height:100%;object-fit:contain;pointer-events:none;" alt=""/>`;
          el.style.background = 'transparent';
        }
        el.dataset.wblUpgraded = '1';
      }
    }
  }

  function healAllBrokenImages() {
    inject4DStyles();
    document.querySelectorAll('img, .token, .warrior, [data-color], #wbl-crown-img, .crown').forEach(upgradeElementToPNG);
  }

  global.WarriorAssets = {
    ASSET_PATHS,
    getWarriorSrc: (c) => ASSET_PATHS.warriors[c] || ASSET_PATHS.warriors.red,
    getCrownSrc: () => ASSET_PATHS.crowns.golden,
    bindSafeImage: (imgEl, src) => { if (imgEl) imgEl.src = src; },
    healAllBrokenImages,
    inject4DStyles
  };

  function start() {
    healAllBrokenImages();
    if (global.MutationObserver && document.body) {
      const obs = new MutationObserver(() => healAllBrokenImages());
      obs.observe(document.body, { childList: true, subtree: true });
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})(typeof window !== 'undefined' ? window : globalThis);
