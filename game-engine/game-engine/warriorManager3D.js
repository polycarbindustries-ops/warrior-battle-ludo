/**
 * warriorManager3D.js
 * Properly awaits async WarriorFactory3D.createWarrior() (Mixamo FBX),
 * attaches WarriorAnimController3D per warrior, hides 2D PNGs only once
 * the 3D model is actually loaded and mounted, and syncs walk/idle/punch.
 */
(function (global) {
  const warriors = new Map(); // key -> { wrapper, model, anim, color, targetPos }
  const pending = new Set();  // keys currently loading async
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

  function ensureWarrior(color, idx, leftPct, topPct) {
    const key = `${String(color).toLowerCase()}-${idx}`;
    if (warriors.has(key)) return warriors.get(key);
    if (pending.has(key)) return null;

    if (!global.WarriorFactory3D || typeof global.WarriorFactory3D.createWarrior !== 'function') {
      return null;
    }

    pending.add(key);
    global.WarriorFactory3D.createWarrior(color)
      .then((res) => {
        pending.delete(key);
        if (!res || !res.wrapper) return;

        const scene = getScene();
        const { x, z } = pctToWorld(leftPct, topPct);
        const wrapper = res.wrapper;
        wrapper.position.set(x, 0, z);
        wrapper.userData.key = key;
        wrapper.userData.color = color;

        let anim = null;
        if (typeof global.WarriorAnimController3D === 'function') {
          anim = new global.WarriorAnimController3D(res.model, res.clips);
        }

        const entry = {
          wrapper,
          model: res.model,
          anim,
          color,
          targetPos: new THREE.Vector3(x, 0, z),
          isWalking: false
        };

        warriors.set(key, entry);
        if (scene) scene.add(wrapper);
      })
      .catch((err) => {
        pending.delete(key);
        console.error('[WarriorManager3D] Failed creating warrior:', key, err);
      });

    return null;
  }

  function syncFromDOM() {
    const scene = getScene();
    if (!scene) return;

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

      const entry = ensureWarrior(color, idx, leftPct, topPct);
      if (!entry) return;

      const { x, z } = pctToWorld(leftPct, topPct);
      entry.wrapper.visible = true;
      entry.targetPos.set(x, 0, z);

      // Hide 2D PNG only after 3D model is ready and visible
      const img = el.querySelector('.warrior-img');
      if (img) {
        img.style.opacity = '0';
        img.style.pointerEvents = 'none';
      }
    });

    // Hide finished (pos === 56) or inactive warriors
    warriors.forEach((entry, key) => {
      if (!seenKeys.has(key)) {
        entry.wrapper.visible = false;
      }
    });
  }

  function triggerCapture(attackerColor, leftPct, topPct) {
    const { x, z } = pctToWorld(leftPct, topPct);
    if (global.WarriorEffects3D && typeof global.WarriorEffects3D.spawnBurst === 'function') {
      global.WarriorEffects3D.spawnBurst(x, 0.35, z, attackerColor);
    }

    warriors.forEach((entry) => {
      if (entry.color === attackerColor && entry.wrapper.visible) {
        const dist = Math.hypot(entry.wrapper.position.x - x, entry.wrapper.position.z - z);
        if (dist < 2.0 && entry.anim && typeof entry.anim.playPunch === 'function') {
          entry.anim.playPunch();
        }
      }
    });
  }

  function clearWarriors() {
    const scene = getScene();
    warriors.forEach((entry) => {
      if (entry.anim && typeof entry.anim.dispose === 'function') entry.anim.dispose();
      if (scene) scene.remove(entry.wrapper);
    });
    warriors.clear();
    pending.clear();
  }

  function startLoop() {
    if (animLoopRunning) return;
    animLoopRunning = true;
    lastFrameTime = performance.now();

    function frame(now) {
      const delta = Math.min((now - lastFrameTime) / 1000, 0.05);
      lastFrameTime = now;

      syncFromDOM();

      warriors.forEach((entry) => {
        if (!entry.wrapper.visible || !entry.targetPos) return;

        const pos = entry.wrapper.position;
        const dx = entry.targetPos.x - pos.x;
        const dz = entry.targetPos.z - pos.z;
        const dist = Math.hypot(dx, dz);

        if (dist > 0.04) {
          const speed = Math.min(dist, Math.max(4.5 * delta, dist * 8 * delta));
          pos.x += (dx / dist) * speed;
          pos.z += (dz / dist) * speed;
          entry.wrapper.rotation.y = Math.atan2(dx, dz);

          if (!entry.isWalking) {
            entry.isWalking = true;
            if (entry.anim && typeof entry.anim.playWalk === 'function') entry.anim.playWalk(1.0);
          }
        } else {
          pos.x = entry.targetPos.x;
          pos.z = entry.targetPos.z;
          if (entry.isWalking) {
            entry.isWalking = false;
            if (entry.anim && typeof entry.anim.playIdle === 'function') entry.anim.playIdle();
          }
        }

        if (entry.anim && typeof entry.anim.update === 'function') {
          entry.anim.update(delta);
        }
      });

      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => setTimeout(startLoop, 300));
  } else {
    setTimeout(startLoop, 300);
  }

  global.WarriorManager3D = {
    warriors,
    ensureWarrior,
    syncFromDOM,
    triggerCapture,
    clearWarriors,
    getWarriorCount: () => warriors.size
  };
})(typeof window !== 'undefined' ? window : globalThis);
