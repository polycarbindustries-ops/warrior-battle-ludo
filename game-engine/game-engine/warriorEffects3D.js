/**
 * Warrior Battle Ludo — 3D Upgrade Module 4: WarriorEffects3D
 * Lightweight, Android-friendly 3D particle & ring VFX for weapon captures:
 * Hammer impact ring + dust, Sword glow slash, Ice freeze burst, Fire burst.
 */
(function (global) {
  const activeEffects = [];

  function getScene() {
    return global.Warrior3DScene ? global.Warrior3DScene.getScene() : null;
  }

  function spawnRing(THREE, scene, pos, colorHex, maxScale = 2.2, duration = 0.55) {
    const geo = new THREE.RingGeometry(0.18, 0.34, 24);
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.9
    });
    const ring = new THREE.Mesh(geo, mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pos.x, 0.14, pos.z);
    scene.add(ring);

    activeEffects.push({
      mesh: ring,
      elapsed: 0,
      duration,
      update: (p) => {
        const s = 0.6 + p * maxScale;
        ring.scale.set(s, s, 1);
        mat.opacity = Math.max(0, 1 - p);
      },
      dispose: () => {
        scene.remove(ring);
        geo.dispose();
        mat.dispose();
      }
    });
  }

  function spawnParticles(THREE, scene, pos, colorHex, count = 16, speed = 2.6, rise = 1.6, duration = 0.65) {
    const geo = new THREE.SphereGeometry(0.065, 6, 6);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 1 });
    const particles = [];

    for (let i = 0; i < count; i++) {
      const m = new THREE.Mesh(geo, mat.clone());
      m.position.set(pos.x, 0.35, pos.z);
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = speed * (0.6 + Math.random() * 0.7);
      m.userData.vx = Math.cos(angle) * spd;
      m.userData.vz = Math.sin(angle) * spd;
      m.userData.vy = rise * (0.6 + Math.random() * 0.8);
      scene.add(m);
      particles.push(m);
    }

    activeEffects.push({
      mesh: null,
      elapsed: 0,
      duration,
      update: (p, dt) => {
        for (let i = 0; i < particles.length; i++) {
          const m = particles[i];
          m.position.x += m.userData.vx * dt;
          m.position.z += m.userData.vz * dt;
          m.position.y += m.userData.vy * dt;
          m.userData.vy -= 4.2 * dt; // soft gravity
          m.material.opacity = Math.max(0, 1 - p);
          const sc = Math.max(0.1, 1 - p * 0.6);
          m.scale.set(sc, sc, sc);
        }
      },
      dispose: () => {
        for (let i = 0; i < particles.length; i++) {
          scene.remove(particles[i]);
          particles[i].material.dispose();
        }
        geo.dispose();
        mat.dispose();
      }
    });
  }

  function triggerCaptureEffect(attackerColor, worldPos) {
    const THREE = global.THREE;
    const scene = getScene();
    if (!THREE || !scene || !worldPos) return;

    const c = (attackerColor || 'red').toLowerCase();
    if (c === 'red') {
      // Hammer impact shockwave + dust
      spawnRing(THREE, scene, worldPos, 0xfbbf24, 2.5, 0.55);
      spawnParticles(THREE, scene, worldPos, 0xd6d3d1, 18, 2.8, 1.8, 0.65);
      spawnParticles(THREE, scene, worldPos, 0xef4444, 10, 2.0, 2.2, 0.55);
    } else if (c === 'green') {
      // Sword glowing trail ring + light sparks
      spawnRing(THREE, scene, worldPos, 0x4ade80, 2.2, 0.45);
      spawnParticles(THREE, scene, worldPos, 0xfde047, 16, 3.0, 1.4, 0.55);
    } else if (c === 'blue') {
      // Ice freeze ring + frost crystals
      spawnRing(THREE, scene, worldPos, 0x38bdf8, 2.4, 0.7);
      spawnParticles(THREE, scene, worldPos, 0xbae6fd, 20, 2.0, 1.5, 0.8);
    } else {
      // Fire burst flames
      spawnRing(THREE, scene, worldPos, 0xf97316, 2.3, 0.55);
      spawnParticles(THREE, scene, worldPos, 0xfb923c, 18, 2.2, 3.0, 0.7);
      spawnParticles(THREE, scene, worldPos, 0xfef08a, 12, 1.4, 2.6, 0.55);
    }
  }

  function updateEffects(dt) {
    for (let i = activeEffects.length - 1; i >= 0; i--) {
      const fx = activeEffects[i];
      fx.elapsed += dt;
      const p = Math.min(1, fx.elapsed / fx.duration);
      try { fx.update(p, dt); } catch (e) {}
      if (fx.elapsed >= fx.duration) {
        try { fx.dispose(); } catch (e) {}
        activeEffects.splice(i, 1);
      }
    }
  }

  function init() {
    if (global.Warrior3DScene && typeof global.Warrior3DScene.onUpdate === 'function') {
      global.Warrior3DScene.onUpdate(updateEffects);
    } else {
      setTimeout(init, 300);
    }
  }

  global.WarriorEffects3D = {
    triggerCaptureEffect,
    updateEffects
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
