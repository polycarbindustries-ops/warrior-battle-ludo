/**
 * Warrior Battle Ludo — Centralized Asset Manager + 4D Live Animation FX
 * Auto-heals broken images (red/green/blue/yellow & Royal Crown) and adds
 * 3D floating/breathing/glowing animations on Web & Android WebView.
 */
(function (global) {
  const ASSET_PATHS = {
    warriors: {
      red: 'assets/characters/red-warrior.png',
      green: 'assets/characters/green-warrior.png',
      yellow: 'assets/characters/yellow-warrior.png',
      blue: 'assets/characters/blue-warrior.png'
    },
    crowns: {
      golden: 'assets/crowns/golden-crown.png'
    }
  };

  function svgToDataUrl(svg) {
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.trim());
  }

  // Fallback SVGs (sirf tab dikhenge jab PNG file missing ya galat path par ho)
  const FALLBACKS = {
    red: svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <defs><linearGradient id="gr" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#ff6b6b"/><stop offset="100%" stop-color="#b71c1c"/></linearGradient></defs>
      <circle cx="50" cy="54" r="38" fill="url(#gr)" stroke="#fde047" stroke-width="5"/>
      <path d="M50 10 L66 34 L50 27 L34 34 Z" fill="#fde047" stroke="#b45309" stroke-width="2"/>
      <path d="M31 48 L69 48 L63 68 L50 79 L37 68 Z" fill="#1e1b2e" stroke="#fde047" stroke-width="2.5"/>
      <path d="M39 55 L46 58 M61 55 L54 58" stroke="#ff5252" stroke-width="4" stroke-linecap="round"/>
    </svg>`),
    green: svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <defs><linearGradient id="gg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#4ade80"/><stop offset="100%" stop-color="#14532d"/></linearGradient></defs>
      <circle cx="50" cy="54" r="38" fill="url(#gg)" stroke="#fde047" stroke-width="5"/>
      <path d="M50 10 L66 34 L50 27 L34 34 Z" fill="#fde047" stroke="#b45309" stroke-width="2"/>
      <path d="M31 48 L69 48 L63 68 L50 79 L37 68 Z" fill="#0d261a" stroke="#fde047" stroke-width="2.5"/>
      <path d="M39 55 L46 58 M61 55 L54 58" stroke="#4ade80" stroke-width="4" stroke-linecap="round"/>
    </svg>`),
    yellow: svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <defs><linearGradient id="gy" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#fde047"/><stop offset="100%" stop-color="#d97706"/></linearGradient></defs>
      <circle cx="50" cy="54" r="38" fill="url(#gy)" stroke="#fef9c3" stroke-width="5"/>
      <path d="M50 10 L66 34 L50 27 L34 34 Z" fill="#fef08a" stroke="#b45309" stroke-width="2"/>
      <path d="M31 48 L69 48 L63 68 L50 79 L37 68 Z" fill="#2d1e00" stroke="#fef08a" stroke-width="2.5"/>
      <path d="M39 55 L46 58 M61 55 L54 58" stroke="#fde047" stroke-width="4" stroke-linecap="round"/>
    </svg>`),
    blue: svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
      <defs><linearGradient id="gb" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#38bdf8"/><stop offset="100%" stop-color="#1e3a8a"/></linearGradient></defs>
      <circle cx="50" cy="54" r="38" fill="url(#gb)" stroke="#fde047" stroke-width="5"/>
      <path d="M50 10 L66 34 L50 27 L34 34 Z" fill="#fde047" stroke="#b45309" stroke-width="2"/>
      <path d="M31 48 L69 48 L63 68 L50 79 L37 68 Z" fill="#081b33" stroke="#fde047" stroke-width="2.5"/>
      <path d="M39 55 L46 58 M61 55 L54 58" stroke="#38bdf8" stroke-width="4" stroke-linecap="round"/>
    </svg>`),
    crown: svgToDataUrl(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 84">
      <defs><linearGradient id="gc" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#fef08a"/><stop offset="50%" stop-color="#f59e0b"/><stop offset="100%" stop-color="#92400e"/></linearGradient></defs>
      <path d="M12 66 L18 22 L42 44 L60 12 L78 44 L102 22 L108 66 Z" fill="url(#gc)" stroke="#fef9c3" stroke-width="3.5" stroke-linejoin="round"/>
      <rect x="14" y="64" width="92" height="11" rx="5" fill="#d97706" stroke="#fef9c3" stroke-width="2"/>
      <circle cx="18" cy="20" r="5" fill="#ef4444" stroke="#fef9c3" stroke-width="1.5"/>
      <circle cx="60" cy="10" r="6" fill="#3b82f6" stroke="#fef9c3" stroke-width="1.5"/>
      <circle cx="102" cy="20" r="5" fill="#22c55e" stroke="#fef9c3" stroke-width="1.5"/>
    </svg>`)
  };

  // ===== 4D LIVE ANIMATION & DEPTH FX (3D + Motion + Glow) =====
  function inject4DStyles() {
    if (document.getElementById('wbl-4d-fx')) return;
    const style = document.createElement('style');
    style.id = 'wbl-4d-fx';
    style.textContent = `
      @keyframes wbl4DCrownFloat {
        0%, 100% {
          transform: perspective(600px) rotateY(-12deg) translateY(0px) scale(1);
          filter: drop-shadow(0 6px 12px rgba(251, 191, 36, 0.75));
        }
        50% {
          transform: perspective(600px) rotateY(12deg) translateY(-6px) scale(1.06);
          filter: drop-shadow(0 12px 20px rgba(253, 224, 71, 0.95));
        }
      }
      @keyframes wbl4DWarriorIdle {
        0%, 100% {
          transform: translateY(0px) scale(1);
          filter: drop-shadow(0 4px 6px rgba(0, 0, 0, 0.55));
        }
        50% {
          transform: translateY(-3px) scale(1.04);
          filter: drop-shadow(0 8px 10px rgba(0, 0, 0, 0.75));
        }
      }
      img[src*="crown"], #wbl-crown-img {
        animation: wbl4DCrownFloat 3.2s ease-in-out infinite !important;
        transform-style: preserve-3d;
        will-change: transform, filter;
      }
      img[src*="warrior"], img[src*="characters/"] {
        animation: wbl4DWarriorIdle 2.4s ease-in-out infinite;
        transition: transform 0.2s ease, filter 0.2s ease;
        will-change: transform;
      }
    `;
    document.head.appendChild(style);
  }

  function detectKey(img) {
    const info = ((img.getAttribute('alt') || '') + ' ' + (img.getAttribute('src') || '')).toLowerCase();
    if (info.includes('crown') || info.includes('royal')) return 'crown';
    if (info.includes('red')) return 'red';
    if (info.includes('green')) return 'green';
    if (info.includes('yellow')) return 'yellow';
    if (info.includes('blue')) return 'blue';
    return null;
  }

  function healImage(img) {
    if (!img || img.dataset.wblHealed === '1') return;
    const key = detectKey(img);
    if (!key) return;

    const applyFallback = () => {
      img.dataset.wblHealed = '1';
      img.alt = '';
      img.src = FALLBACKS[key];
      img.style.objectFit = 'contain';
    };

    if (!img.complete || img.naturalWidth === 0) {
      applyFallback();
    } else {
      img.addEventListener('error', applyFallback, { once: true });
    }
  }

  function healAllBrokenImages() {
    document.querySelectorAll('img').forEach(healImage);
  }

  function startObserver() {
    if (!global.MutationObserver || !document.body) return;
    const observer = new MutationObserver(() => healAllBrokenImages());
    observer.observe(document.body, { childList: true, subtree: true });
  }

  global.WarriorAssets = {
    ASSET_PATHS,
    FALLBACKS,
    getWarriorSrc: (c) => ASSET_PATHS.warriors[c] || FALLBACKS[c] || FALLBACKS.red,
    getCrownSrc: () => ASSET_PATHS.crowns.golden || FALLBACKS.crown,
    bindSafeImage: (imgEl, src, fallbackKey) => {
      if (!imgEl) return;
      imgEl.alt = '';
      imgEl.onerror = () => {
        imgEl.onerror = null;
        imgEl.src = FALLBACKS[fallbackKey] || FALLBACKS.crown;
      };
      imgEl.src = src;
    },
    healAllBrokenImages,
    inject4DStyles
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      inject4DStyles();
      healAllBrokenImages();
      startObserver();
    });
  } else {
    inject4DStyles();
    healAllBrokenImages();
    startObserver();
  }
})(typeof window !== 'undefined' ? window : globalThis);
