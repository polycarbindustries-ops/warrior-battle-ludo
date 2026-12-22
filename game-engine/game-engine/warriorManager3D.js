/**
 * Warrior Battle Ludo — 3D Upgrade Module 5: WarriorManager3D
 * Master controller syncing existing HTML Ludo tokens with animated 3D warriors,
 * walking rotation/movement, and weapon-specific capture VFX.
 */
(function (global) {
  const warriors = new Map(); // tokenKey -> { mesh, color, targetX, targetZ }

  function getScene() {
    return global.Warrior3DScene ? global.Warrior3DScene.getScene() : null;
  }

  function detectColor(el) {
    const info = (
      (el.className || '') + ' ' +
      (el.id || '') + ' ' +
      (el.getAttribute('data-color') || '') + ' ' +
      (el.getAttribute('alt') || '')
    ).toLowerCase();
    if (info.includes('red')) return 'red';
    if (info.includes('green')) return 'green';
    if (info.includes('yellow')) return 'yellow';
    if (info.includes('blue')) return 'blue';
    return null;
  }

  function getTokenBoardPct(el, boardRect) {
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;
    const leftPct = ((cx - boardRect.left) / boardRect.width) * 100;
    const topPct = ((cy - boardRect.top) / boardRect.height) * 100;
    return { leftPct, topPct };
  }

  function findBoardElement() {
    return document.querySelector('#board, .board, #ludo-board, .ludo-board, [class*="board-wrap"]');
  }

  function syncTokens() {
    const scene = getScene();
    const factory = global.WarriorFactory3D;
    const board = findBoardElement();
    if (!scene || !factory || !board || !global.Warrior3DScene.isReady()) return;

    const boardRect = board.getBoundingClientRect();
    if (boardRect.width < 50 || boardRect.height < 50) return;

    const tokenEls = board.querySelectorAll('.token, .warrior, [data-color]');
    const seenKeys = new Set();

    tokenEls.forEach((el, idx) => {
      const color = detectColor(el);
      if (!color) return;

      const key = el.id || el.dataset.wblKey || `${color}_${idx}`;
      el.dataset.wblKey = key;
      seenKeys.add(key);

      const { leftPct, topPct } = getTokenBoardPct(el, boardRect);
      const world = global.Warrior3DScene.boardPctToWorld(leftPct, topPct);

      // Hide flat 2D token face so 3D miniature stands cleanly on top
      el.style.opacity = '0.01';

      if (!warriors.has(key)) {
        const mesh = factory.createWarriorMesh(color);
        if (!mesh) return;
        mesh.position.set(world.x, 0, world.z);
        scene.add(mesh);
        warriors.set(key, {
          mesh,
          color,
          targetX: world.x,
          targetZ: world.z
        });
      } else {
        const entry = warriors.get(key);
        entry.targetX = world.x;
        entry.targetZ = world.z;
      }
    });

    // Clean up removed tokens
    for (const [key, entry] of warriors.entries()) {
      if (!seenKeys.has(key)) {
        scene.remove(entry.mesh);
        warriors.delete(key);
      }
    }
  }

  function updateWarriors(dt) {
    const anim = global.WarriorAnimController3D;
    for (const entry of warriors.values()) {
      const { mesh, targetX, targetZ } = entry;
      const dx = targetX - mesh.position.x;
      const dz = targetZ - mesh.position.z;
      const dist = Math.hypot(dx, dz);

      if (dist > 0.04) {
        const moveSpeed = 5.5;
        const step = Math.min(dist, moveSpeed * dt);
        mesh.position.x += (dx / dist) * step;
        mesh.position.z += (dz / dist) * step;

        // Rotate smoothly toward movement direction
        mesh.rotation.y = Math.atan2(dx, dz);

        if (anim && mesh.userData.state !== 'ATTACKING' && mesh.userData.state !== 'FROZEN') {
          anim.setState(mesh, dist > 2.2 ? 'RUNNING' : 'WALKING');
        }
      } else {
        mesh.position.x = targetX;
        mesh.position.z = targetZ;
        if (anim && (mesh.userData.state === 'WALKING' || mesh.userData.state === 'RUNNING')) {
          anim.setState(mesh, 'IDLE');
        }
      }

      if (anim) anim.updateWarrior(mesh, dt);
    }
  }

  function triggerCapture(attackerColor, leftPct, topPct) {
    const world = global.Warrior3DScene
      ? global.Warrior3DScene.boardPctToWorld(leftPct, topPct)
      : { x: 0, z: 0 };

    if (global.WarriorEffects3D) {
      global.WarriorEffects3D.triggerCaptureEffect(attackerColor, world);
    }

    // Play attack animation on nearest warrior of attackerColor
    let closest = null;
    let minD = Infinity;
    for (const entry of warriors.values()) {
      if (entry.color !== (attackerColor || '').toLowerCase()) continue;
      const d = Math.hypot(entry.mesh.position.x - world.x, entry.mesh.position.z - world.z);
      if (d < minD) {
        minD = d;
        closest = entry.mesh;
      }
    }
    if (closest && global.WarriorAnimController3D) {
      global.WarriorAnimController3D.setState(closest, 'ATTACKING', 0.6);
    }
  }

  function init() {
    if (global.Warrior3DScene && typeof global.Warrior3DScene.onUpdate === 'function') {
      global.Warrior3DScene.onUpdate(updateWarriors);
      setInterval(syncTokens, 160);
    } else {
      setTimeout(init, 300);
    }
  }

  global.WarriorManager3D = {
    syncTokens,
    triggerCapture,
    getWarriors: () => warriors
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
