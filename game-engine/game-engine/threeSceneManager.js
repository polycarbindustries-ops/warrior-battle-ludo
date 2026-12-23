/**
 * warriorManager3D.js
 * Fixed version:
 * - Parses CSS percentage strings safely with parseFloat()
 * - Handles object clips ({ idle, walk, punch }) properly
 * - Clean async FBX loading with generation guard & 2D fallback
 */
(function (global) {
  'use strict';

  const warriors = new Map();
  const pending = new Map();

  const BOARD_WORLD_SIZE = 15;
  const MOVE_SPEED = 4.5;
  const STOP_DISTANCE = 0.04;
  const MAX_DELTA = 0.05;

  let generation = 0;
  let animationFrameId = null;
  let lastFrameTime = 0;
  let destroyed = false;

  function makeKey(color, idx) {
    return `${String(color).toLowerCase()}-${idx}`;
  }

  function pctToWorld(leftVal, topVal) {
    const left = parseFloat(leftVal);
    const top = parseFloat(topVal);

    const safeLeft = Number.isFinite(left) ? left : 50;
    const safeTop = Number.isFinite(top) ? top : 50;

    return {
      x: ((safeLeft / 100) - 0.5) * BOARD_WORLD_SIZE,
      z: ((safeTop / 100) - 0.5) * BOARD_WORLD_SIZE
    };
  }

  function getScene() {
    try {
      if (
        global.ThreeSceneManager &&
        typeof global.ThreeSceneManager.getScene === 'function'
      ) {
        return global.ThreeSceneManager.getScene();
      }
      return global.warriorScene3D || null;
    } catch (error) {
      console.error('[Warrior3D] Scene access failed:', error);
      return null;
    }
  }

  function getTokenElement(key) {
    return document.querySelector(`#tokensLayer .token[data-id="${key}"]`);
  }

  function showFallback(el) {
    if (!el) return;
    const img = el.querySelector('.warrior-img');
    if (img) {
      img.style.opacity = '1';
      img.style.pointerEvents = '';
    }
  }

  function hideFallback(el) {
    if (!el) return;
    const img = el.querySelector('.warrior-img');
    if (img) {
      img.style.opacity = '0';
      img.style.pointerEvents = 'none';
    }
  }

  function disposeEntry(entry) {
    if (!entry) return;
    try {
      if (entry.anim && typeof entry.anim.dispose === 'function') {
        entry.anim.dispose();
      }
    } catch (error) {
      console.warn('[Warrior3D] Animation cleanup failed:', error);
    }
    try {
      const scene = getScene();
      if (scene && entry.mounted) {
        scene.remove(entry.wrapper);
      }
    } catch (error) {
      console.warn('[Warrior3D] Scene cleanup failed:', error);
    }
    entry.wrapper.visible = false;
  }

  function mountEntry(entry) {
    if (!entry || entry.mounted) return true;
    const scene = getScene();
    if (!scene || typeof scene.add !== 'function') return false;

    try {
      scene.add(entry.wrapper);
      entry.mounted = true;
      const el = getTokenElement(entry.key);
      if (el) hideFallback(el);
      return true;
    } catch (error) {
      console.error('[Warrior3D] Mount failed:', entry.key, error);
      return false;
    }
  }

  function ensureWarrior(color, idx, leftPct, topPct) {
    if (destroyed) return null;

    const key = makeKey(color, idx);
    const existing = warriors.get(key);
    const worldPos = pctToWorld(leftPct, topPct);

    if (existing) {
      existing.targetPos.x = worldPos.x;
      existing.targetPos.z = worldPos.z;
      return existing;
    }

    if (pending.has(key)) return null;

    const factory = global.WarriorFactory3D;
    if (!factory || typeof factory.createWarrior !== 'function') {
      return null;
    }

    const requestGeneration = generation;
    pending.set(key, requestGeneration);

    Promise.resolve()
      .then(() => factory.createWarrior(color))
      .then((res) => {
        if (pending.get(key) !== requestGeneration) return;
        pending.delete(key);

        if (destroyed || requestGeneration !== generation) return;
        if (!res || !res.wrapper || !res.model) {
          console.error('[Warrior3D] Invalid warrior model:', key);
          return;
        }

        const el = getTokenElement(key);
        if (!el) return;

        const pos = pctToWorld(el.style.left, el.style.top);
        const wrapper = res.wrapper;

        wrapper.position.set(pos.x, 0, pos.z);
        wrapper.visible = true;
        wrapper.userData = wrapper.userData || {};
        wrapper.userData.key = key;
        wrapper.userData.color = color;

        let anim = null;
        try {
          if (typeof global.WarriorAnimController3D === 'function') {
            anim = new global.WarriorAnimController3D(res.model, res.clips || {});
          }
        } catch (error) {
          console.error('[Warrior3D] Animation setup failed:', error);
        }

        const entry = {
          key,
          wrapper,
          model: res.model,
          anim,
          color: String(color).toLowerCase(),
          targetPos: { x: pos.x, z: pos.z },
          isWalking: false,
          mounted: false
        };

        warriors.set(key, entry);

        if (mountEntry(entry) && anim && typeof anim.playIdle === 'function') {
          anim.playIdle();
        }
        syncFromDOM();
      })
      .catch((error) => {
        if (pending.get(key) === requestGeneration) pending.delete(key);
        if (requestGeneration === generation) {
          console.error('[Warrior3D] Failed loading:', key, error);
        }
      });

    return null;
  }

  function syncFromDOM() {
    if (destroyed) return;
    const layer = document.querySelector('#tokensLayer');
    if (!layer) return;

    const domTokens = layer.querySelectorAll('.token');
    const seenKeys = new Set();

    domTokens.forEach((el) => {
      const id = el.dataset.id;
      if (!id) return;

      const separator = id.lastIndexOf('-');
      if (separator <= 0) return;

      const color = id.slice(0, separator);
      const idx = Number(id.slice(separator + 1));
      if (!Number.isInteger(idx) || idx < 0) return;

      const key = makeKey(color, idx);
      seenKeys.add(key);

      const pos = pctToWorld(el.style.left, el.style.top);
      const entry = warriors.get(key);

      if (!entry) {
        ensureWarrior(color, idx, el.style.left, el.style.top);
        return;
      }

      entry.targetPos.x = pos.x;
      entry.targetPos.z = pos.z;

      if (!entry.mounted && !mountEntry(entry)) {
        showFallback(el);
        return;
      }

      entry.wrapper.visible = true;
      hideFallback(el);
    });

    warriors.forEach((entry, key) => {
      if (!seenKeys.has(key)) {
        entry.wrapper.visible = false;
        if (entry.isWalking) {
          entry.isWalking = false;
          if (entry.anim && typeof entry.anim.playIdle === 'function') {
            entry.anim.playIdle();
          }
        }
      }
    });
  }

  function updateWarrior(entry, delta) {
    if (!entry.wrapper.visible) return;

    const pos = entry.wrapper.position;
    const target = entry.targetPos;
    const dx = target.x - pos.x;
    const dz = target.z - pos.z;
    const distance = Math.hypot(dx, dz);

    if (distance > STOP_DISTANCE) {
      const step = Math.min(distance, MOVE_SPEED * delta);
      pos.x += (dx / distance) * step;
      pos.z += (dz / distance) * step;
      entry.wrapper.rotation.y = Math.atan2(dx, dz);

      if (!entry.isWalking) {
        entry.isWalking = true;
        if (entry.anim && typeof entry.anim.playWalk === 'function') {
          entry.anim.playWalk(1.0);
        }
      }
    } else {
      pos.x = target.x;
      pos.z = target.z;
      if (entry.isWalking) {
        entry.isWalking = false;
        if (entry.anim && typeof entry.anim.playIdle === 'function') {
          entry.anim.playIdle();
        }
      }
    }

    if (entry.anim && typeof entry.anim.update === 'function') {
      try {
        entry.anim.update(delta);
      } catch (error) {
        console.error('[Warrior3D] Animation update failed:', error);
      }
    }
  }

  function frame(now) {
    if (destroyed) {
      animationFrameId = null;
      return;
    }

    const delta = Math.min(Math.max((now - lastFrameTime) / 1000, 0), MAX_DELTA);
    lastFrameTime = now;

    syncFromDOM();
    warriors.forEach((entry) => updateWarrior(entry, delta));
    animationFrameId = requestAnimationFrame(frame);
  }

  function startLoop() {
    if (destroyed || animationFrameId !== null) return;
    lastFrameTime = performance.now();
    animationFrameId = requestAnimationFrame(frame);
  }

  function stopLoop() {
    if (animationFrameId !== null) {
      cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }
  }

  function triggerCapture(attackerColor, leftPct, topPct) {
    const pos = pctToWorld(leftPct, topPct);
    const effects = global.WarriorEffects3D;
    if (effects && typeof effects.spawnBurst === 'function') {
      effects.spawnBurst(pos.x, 0.35, pos.z, attackerColor);
    }

    const color = String(attackerColor).toLowerCase();
    warriors.forEach((entry) => {
      if (
        entry.color !== color ||
        !entry.wrapper.visible ||
        !entry.anim ||
        typeof entry.anim.playPunch !== 'function'
      ) {
        return;
      }
      const dx = entry.wrapper.position.x - pos.x;
      const dz = entry.wrapper.position.z - pos.z;
      if (Math.hypot(dx, dz) < 2.0) {
        entry.anim.playPunch();
      }
    });
  }

  function clearWarriors() {
    generation++;
    pending.clear();
    warriors.forEach((entry) => {
      disposeEntry(entry);
      const el = getTokenElement(entry.key);
      if (el) showFallback(el);
    });
    warriors.clear();
  }

  function destroy() {
    if (destroyed) return;
    destroyed = true;
    stopLoop();
    clearWarriors();
  }

  function initialize() {
    if (!destroyed) startLoop();
  }

  global.WarriorManager3D = {
    warriors,
    ensureWarrior,
    syncFromDOM,
    triggerCapture,
    clearWarriors,
    startLoop,
    stopLoop,
    destroy,
    getWarriorCount: () => warriors.size,
    getPendingCount: () => pending.size
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initialize, { once: true });
  } else {
    initialize();
  }
})(typeof window !== 'undefined' ? window : globalThis);
