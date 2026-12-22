/**
 * Warrior Battle Ludo — Per-Player Bottom-Left Perspective
 * Rotates the board smoothly so whichever color YOU are playing
 * always sits in the BOTTOM-LEFT corner on your mobile screen,
 * while keeping all 3D warriors, tokens, and crown upright!
 */
(function (global) {
  // Base positions on your current board:
  // Blue = Bottom-Left (0 deg)
  // Red = Top-Left (-90 / 270 deg)
  // Green = Top-Right (180 deg)
  // Yellow = Bottom-Right (90 deg)
  const ROTATION_MAP = {
    blue: 0,
    red: 270,
    green: 180,
    yellow: 90
  };

  let currentColor = 'red';

  function injectStyles() {
    if (document.getElementById('wbl-perspective-css')) return;
    const style = document.createElement('style');
    style.id = 'wbl-perspective-css';
    style.textContent = `
      .wbl-board-rotated {
        transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1) !important;
        transform-origin: center center !important;
      }
      .wbl-counter-rot {
        transition: transform 0.45s cubic-bezier(0.22, 1, 0.36, 1) !important;
        transform-origin: center center !important;
      }
    `;
    document.head.appendChild(style);
  }

  function findBoardElement() {
    return document.querySelector('#board, .board, #ludo-board, .ludo-board, [class*="board-wrap"]');
  }

  function applyPerspective(color) {
    injectStyles();
    const c = (color || currentColor || 'red').toLowerCase();
    currentColor = ROTATION_MAP[c] !== undefined ? c : 'red';
    const deg = ROTATION_MAP[currentColor];
    const counter = deg === 0 ? 0 : -deg;

    const board = findBoardElement();
    if (!board) return;

    board.classList.add('wbl-board-rotated');
    board.style.transform = `rotate(${deg}deg)`;

    // Keep all tokens, warriors, crown, and stars upright
    board.querySelectorAll('.token, .warrior, img[src*="characters/"], img[src*="crown"], #wbl-crown-img').forEach(el => {
      el.classList.add('wbl-counter-rot');
      el.style.transform = `rotate(${counter}deg)`;
    });
  }

  function detectLocalPlayerColor() {
    // Save/read local player's color (useful for Online & Pass & Play)
    const saved = localStorage.getItem('wbl_my_color');
    if (saved && ROTATION_MAP[saved] !== undefined) return saved;
    return 'red';
  }

  function setMyColor(color) {
    const c = (color || 'red').toLowerCase();
    if (ROTATION_MAP[c] === undefined) return;
    localStorage.setItem('wbl_my_color', c);
    applyPerspective(c);
  }

  function init() {
    applyPerspective(detectLocalPlayerColor());

    // Keep perspective synced if tokens re-render dynamically
    if (global.MutationObserver && document.body) {
      let t = null;
      const obs = new MutationObserver(() => {
        clearTimeout(t);
        t = setTimeout(() => applyPerspective(currentColor), 120);
      });
      obs.observe(document.body, { childList: true, subtree: true });
    }
  }

  global.WarriorPerspective = {
    ROTATION_MAP,
    setMyColor,
    applyPerspective,
    getMyColor: () => currentColor
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
