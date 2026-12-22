/**
 * Warrior Battle Ludo — Module 3: 3D Warrior Animation Controller
 * Fixes Bug #6: Natural walking cycle with visible leg/arm swing (no sliding)
 * - Supports procedural articulated rigs (from warriorFactory3D.js)
 * - Also supports THREE.AnimationMixer with smooth 0.2s cross-fade for future GLB/Mixamo clips
 */
(function (global) {
  function lerp(a, b, t) {
    return a + (b - a) * Math.min(1, Math.max(0, t));
  }

  /**
   * Optional helper to attach a THREE.AnimationMixer when using GLB/Mixamo models
   */
  function attachMixer(warrior, idleClip, walkClip) {
    if (!warrior || typeof THREE === 'undefined' || !idleClip || !walkClip) return null;
    const mixer = new THREE.AnimationMixer(warrior);
    const idle = mixer.clipAction(idleClip);
    const walk = mixer.clipAction(walkClip);
    idle.play();

    warrior.userData.mixer = mixer;
    warrior.userData.actions = { idle, walk };
    warrior.userData.startWalking = function () {
      idle.fadeOut(0.2);
      walk.reset().fadeIn(0.2).play();
    };
    warrior.userData.stopWalking = function () {
      walk.fadeOut(0.2);
      idle.reset().fadeIn(0.2).play();
    };
    return mixer;
  }

  function setState(warrior, state = 'idle') {
    if (!warrior || !warrior.userData) return;
    const prev = warrior.userData.animState;
    if (prev === state) return;
    warrior.userData.animState = state;

    // If GLB AnimationMixer actions are attached, use 0.2s cross-fade
    if (state === 'walk' && typeof warrior.userData.startWalking === 'function') {
      warrior.userData.startWalking();
    } else if (state === 'idle' && typeof warrior.userData.stopWalking === 'function') {
      warrior.userData.stopWalking();
    }

    if (state === 'attack') {
      warrior.userData.attackTimer = 0.42;
    }
    if (state === 'victory') {
      warrior.userData.victoryTimer = 0;
    }
  }

  function update(warrior, delta = 0.016) {
    if (!warrior || !warrior.userData) return;
    const dt = Math.min(delta, 0.05);

    // 1. Update GLB AnimationMixer if present
    if (warrior.userData.mixer) {
      warrior.userData.mixer.update(dt);
    }

    // 2. Update procedural articulated rig (visible legs, arms, weapon, body)
    const rig = warrior.userData.rig;
    if (!rig) return;

    warrior.userData.animTime = (warrior.userData.animTime || 0) + dt;
    const t = warrior.userData.animTime;
    const state = warrior.userData.animState || 'idle';
    const blend = 10 * dt; // Smooth ~0.2s transition feel

    const { bodyRig, leftLeg, rightLeg, leftArm, rightArm, weaponPivot } = rig;

    if (state === 'walk') {
      // Natural brisk walking cycle with visible leg & arm swing
      const cycle = t * 11.5;
      const stride = 0.58; // ~33 deg leg swing

      leftLeg.rotation.x = lerp(leftLeg.rotation.x, Math.sin(cycle) * stride, blend);
      rightLeg.rotation.x = lerp(rightLeg.rotation.x, -Math.sin(cycle) * stride, blend);

      leftArm.rotation.x = lerp(leftArm.rotation.x, -Math.sin(cycle) * 0.45, blend);
      rightArm.rotation.x = lerp(rightArm.rotation.x, Math.sin(cycle) * 0.35 - 0.15, blend);

      // Subtle vertical stride bob (feet stay grounded on contact)
      bodyRig.position.y = lerp(bodyRig.position.y, Math.abs(Math.sin(cycle)) * 0.032, blend);
      bodyRig.rotation.z = lerp(bodyRig.rotation.z, Math.sin(cycle) * 0.04, blend);
      bodyRig.rotation.x = lerp(bodyRig.rotation.x, 0.08, blend); // Slight forward lean
      weaponPivot.rotation.x = lerp(weaponPivot.rotation.x, 0, blend);
    } else if (state === 'attack') {
      warrior.userData.attackTimer = (warrior.userData.attackTimer || 0) - dt;
      const p = 1 - Math.max(0, warrior.userData.attackTimer / 0.42);
      const swing = Math.sin(p * Math.PI);

      // Planted feet, strong right-arm weapon swing
      leftLeg.rotation.x = lerp(leftLeg.rotation.x, -0.18, blend);
      rightLeg.rotation.x = lerp(rightLeg.rotation.x, 0.18, blend);
      rightArm.rotation.x = lerp(rightArm.rotation.x, -1.6 + swing * 2.1, blend * 1.4);
      bodyRig.position.y = lerp(bodyRig.position.y, swing * 0.04, blend);
      bodyRig.rotation.x = lerp(bodyRig.rotation.x, swing * 0.16, blend);

      if (warrior.userData.attackTimer <= 0) {
        setState(warrior, 'idle');
      }
    } else if (state === 'victory') {
      const bounce = Math.abs(Math.sin(t * 7.5));
      leftLeg.rotation.x = lerp(leftLeg.rotation.x, 0, blend);
      rightLeg.rotation.x = lerp(rightLeg.rotation.x, 0, blend);
      leftArm.rotation.x = lerp(leftArm.rotation.x, -2.2, blend);
      rightArm.rotation.x = lerp(rightArm.rotation.x, -2.2, blend);
      bodyRig.position.y = lerp(bodyRig.position.y, bounce * 0.12, blend);
      bodyRig.rotation.z = lerp(bodyRig.rotation.z, Math.sin(t * 4) * 0.06, blend);
    } else {
      // Calm, grounded idle breathing in place (no sliding or jumping)
      const breath = Math.sin(t * 2.4);
      leftLeg.rotation.x = lerp(leftLeg.rotation.x, 0, blend);
      rightLeg.rotation.x = lerp(rightLeg.rotation.x, 0, blend);
      leftArm.rotation.x = lerp(leftArm.rotation.x, breath * 0.05, blend);
      rightArm.rotation.x = lerp(rightArm.rotation.x, -0.18 + breath * 0.05, blend);
      bodyRig.position.y = lerp(bodyRig.position.y, breath * 0.008, blend);
      bodyRig.rotation.z = lerp(bodyRig.rotation.z, 0, blend);
      bodyRig.rotation.x = lerp(bodyRig.rotation.x, 0, blend);
      weaponPivot.rotation.x = lerp(weaponPivot.rotation.x, 0, blend);
    }
  }

  global.WarriorAnimController3D = {
    attachMixer,
    setState,
    update
  };
})(typeof window !== 'undefined' ? window : globalThis);
