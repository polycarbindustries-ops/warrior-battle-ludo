/**
 * Warrior Battle Ludo — Module 4: 3D Warrior Manager (Map Duplicate Guard & Sync)
 * Fixes:
 * - Bug #4: Mounts upright metallic 3D Royal Crown at board center
 * - Bug #5: Accurate cell-center alignment (board % -> Three.js world coordinates)
 * - Bug #6: Smooth interpolation with walk <-> idle animation state transitions
 * - Bug #7: Map-based duplicate warrior guard + hides overlapping 2D PNG images
 */
(function (global) {
  const warriors = new Map();
  let crownMesh = null;
  let sceneRef = null;
  let animLoopRunning = false;
  let lastFrameTime = performance.now();

  // Converts board CSS percentage (0..100) to Three.js world coords (-7.5..7.5)
  const BOARD_WORLD_SIZE = 15;
  function pctToWorld(leftPct, topPct) {
    const x = ((Number(leftPct) / 100) - 0.5) * BOARD_WORLD_SIZE;
    const z = ((Number(topPct) / 100) - 0.5) * BOARD_WORLD_SIZE;
    return { x, z };
  }

  function getScene() {
    if (sceneRef) return sceneRef;
    if (global.ThreeSceneManager && typeof global.ThreeSceneManager.getScene === 'function') {
      sceneRef = global.ThreeSceneManager.getScene();
    } else if (global.warriorScene3D) {
      sceneRef = global.warriorScene3D;
    }
    return sceneRef;
  }

  /**
   * Bug #7 Fix: Strict Map-based registration to prevent duplicate warriors
   */
  function registerWarrior(playerId, tokenId, model) {
    const key = `${String(playerId).toLowerCase()}-${tokenId}`;
    const scene = getScene();

    if (warriors.has(key)) {
      console.warn('Duplicate warrior prevented:', key);
      return warriors.get(key);
    }

    model.userData.key = key;
    model.userData.targetPos = model.position.clone();
    warriors.set(key, model);
    if (scene) scene.add(model);
    return model;
  }

  function ensureWarrior(color, idx, leftPct, topPct) {
    const key = `${String(color).toLowerCase()}-${idx}`;
    if (warriors.has(key)) return warriors.get(key);

    if (!global.WarriorFactory3D || typeof global.WarriorFactory3D.createWarrior !== 'function') {
      return null;
    }

    const model = global.WarriorFactory3D.createWarrior(color);
    const { x, z } = pctToWorld(leftPct, topPct);
    model.position.set(x, 0, z);
    model.userData.targetPos = new THREE.Vector3(x, 0, z);
    return registerWarrior(color, idx, model);
  }

  /**
   * Bug #4 Fix: Mount real 3D Royal Crown upright at the center of the board
   */
  function ensureCrown3D() {
    const scene = getScene();
    if (!scene || crownMesh) return crownMesh;
    if (!global.WarriorFactory3D || typeof global.WarriorFactory3D.createCrown3D !== 'function') {
      return null;
    }

    crownMesh = global.WarriorFactory3D.createCrown3D();
    crownMesh.position.set(0, 0.08, 0);
    crownMesh.scale.set(1.15, 1.15, 1.15);
    scene.add(crownMesh);

    // Hide flat 2D paper crown PNG so it doesn't overlap
    document.querySelectorAll('.crown-3d-img, .crown-png').forEach((el) => {
      el.style.opacity = '0';
      el.style.pointerEvents = 'none';
    });

    return crownMesh;
  }

  /**
   * Hides duplicate 2D warrior PNG images while keeping click hitboxes intact
   */
  function hide2DWarriorOverlays() {
    document.querySelectorAll('.token .warrior-img').forEach((img) => {
      img.style.opacity = '0';
      img.style.pointerEvents = 'none';
    });
  }

  /**
   * Syncs DOM token positions to 3D warriors cleanly without duplicates
   */
  function syncFromDOM() {
    const scene = getScene();
    if (!scene) return;

    ensureCrown3D();

    const domTokens = document.querySelectorAll('#tokensLayer .token');
    const seenKeys = new Set();

    domTokens.forEach((el) => {
      const id = el.dataset.id; // e.g., "red-0"
      if (!id || !id.includes('-')) return;
      const [color, idxStr] = id.split('-');
      const idx = Number(idxStr);
      const topPct = parseFloat(el.style.top) || 50;
      const leftPct = parseFloat(el.style.left) || 50;
      const key = `${color.toLowerCase()}-${idx}`;
      seenKeys.add(key);

      const w = ensureWarrior(color, idx, leftPct, topPct);
      if (!w) return;

      const { x, z } = pctToWorld(leftPct, topPct);
      w.visible = true;
      w.userData.targetPos.set(x, 0, z);

      // Keep 2D image hidden to prevent double-render glitch
      const img = el.querySelector('.warrior-img');
      if (img) img.style.opacity = '0';
    });

    // Hide finished (pos === 56) or unused warriors without recreating
    warriors.forEach((w, key) => {
      if (!seenKeys.has(key)) {
        w.visible = false;
      }
    });
  }

  function triggerCapture(attackerColor, leftPct, topPct) {
    const { x, z } = pctToWorld(leftPct, topPct);
    if (global.WarriorEffects3D && typeof global.WarriorEffects3D.spawnBurst === 'function') {
      global.WarriorEffects3D.spawnBurst(x, 0.35, z, attackerColor);
    }

    // Play attack animation on the closest warrior of attackerColor
    warriors.forEach((w) => {
      if (w.userData.color === attackerColor && w.visible) {
        const dist = Math.hypot(w.position.x - x, w.position.z - z);
        if (dist < 1.8 && global.WarriorAnimController3D) {
          global.WarriorAnimController3D.setState(w, 'attack');
        }
      }
    });
  }

  function clearWarriors() {
    const scene = getScene();
    warriors.forEach((w) => {
      if (scene) scene.remove(w);
    });
    warriors.clear();
  }

  function startLoop() {
    if (animLoopRunning) return;
    animLoopRunning = true;
    lastFrameTime = performance.now();

    function frame(now) {
      const delta = Math.min((now - lastFrameTime) / 1000, 0.05);
      lastFrameTime = now;

      // Sync lightweight positions & animate all registered warriors
      syncFromDOM();

      warriors.forEach((w) => {
        if (!w.visible || !w.userData.targetPos) return;

        const dx = w.userData.targetPos.x - w.position.x;
        const dz = w.userData.targetPos.z - w.position.z;
        const dist = Math.hypot(dx, dz);

        if (dist > 0.04) {
          const speed = Math.min(dist, Math.max(4.5 * delta, dist * 8 * delta));
          w.position.x += (dx / dist) * speed;
          w.position.z += (dz / dist) * speed;

          // Face the movement direction smoothly
          const targetAngle = Math.atan2(dx, dz);
          w.rotation.y = targetAngle;

          if (global.WarriorAnimController3D && w.userData.animState !== 'attack') {
            global.WarriorAnimController3D.setState(w, 'walk');
          }
        } else {
          w.position.x = w.userData.targetPos.x;
          w.position.z = w.userData.targetPos.z;
          if (global.WarriorAnimController3D && w.userData.animState === 'walk') {
            global.WarriorAnimController3D.setState(w, 'idle');
          }
        }

        if (global.WarriorAnimController3D) {
          global.WarriorAnimController3D.update(w, delta);
        }
      });

      // Gentle upright crown gleam rotation (no flat paper flip)
      if (crownMesh) {
        crownMesh.rotation.y += delta * 0.45;
      }

      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  // Auto-start once DOM & Three.js are ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(startLoop, 300));
  } else {
    setTimeout(startLoop, 300);
  }

  global.WarriorManager3D = {
    warriors,
    registerWarrior,
    ensureWarrior,
    ensureCrown3D,
    syncFromDOM,
    hide2DWarriorOverlays,
    triggerCapture,
    clearWarriors,
    getWarriorCount: () => warriors.size
  };
})(typeof window !== 'undefined' ? window : globalThis);
