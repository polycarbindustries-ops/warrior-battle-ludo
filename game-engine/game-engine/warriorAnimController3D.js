/**
 * Warrior Battle Ludo — 3D Upgrade Module 3: WarriorAnimController3D
 * State-based animation controller for 3D miniature warriors.
 * Prevents conflicting states and smoothly blends IDLE, WALKING, ATTACKING,
 * FROZEN, VICTORY, and DEFEAT poses.
 */
(function (global) {
  const VALID_STATES = [
    'IDLE',
    'WALKING',
    'RUNNING',
    'ATTACKING',
    'HIT_REACTION',
    'FROZEN',
    'VICTORY',
    'DEFEAT',
    'RETURNING_HOME'
  ];

  function lerp(a, b, t) {
    return a + (b - a) * Math.min(1, Math.max(0, t));
  }

  function setState(mesh, nextState, durationSec = 0) {
    if (!mesh || !mesh.userData || !mesh.userData.rig) return;
    const s = VALID_STATES.includes(nextState) ? nextState : 'IDLE';
    mesh.userData.state = s;
    mesh.userData.stateElapsed = 0;
    mesh.userData.stateDuration = durationSec > 0 ? durationSec : 0;
  }

  function resetPose(rig, blend) {
    rig.body.position.y = lerp(rig.body.position.y, 0.12, blend);
    rig.body.rotation.x = lerp(rig.body.rotation.x, 0, blend);
    rig.body.rotation.z = lerp(rig.body.rotation.z, 0, blend);
    rig.leftLeg.rotation.x = lerp(rig.leftLeg.rotation.x, 0, blend);
    rig.rightLeg.rotation.x = lerp(rig.rightLeg.rotation.x, 0, blend);
    rig.leftArmPivot.rotation.x = lerp(rig.leftArmPivot.rotation.x, 0, blend);
    rig.rightArmPivot.rotation.x = lerp(rig.rightArmPivot.rotation.x, 0, blend);
    rig.rightArmPivot.rotation.z = lerp(rig.rightArmPivot.rotation.z, 0, blend);
  }

  function updateWarrior(mesh, dt) {
    if (!mesh || !mesh.userData || !mesh.userData.rig) return;
    const rig = mesh.userData.rig;
    const state = mesh.userData.state || 'IDLE';
    const color = mesh.userData.color || 'red';

    mesh.userData.animTime = (mesh.userData.animTime || 0) + dt;
    mesh.userData.stateElapsed = (mesh.userData.stateElapsed || 0) + dt;

    const t = mesh.userData.animTime;
    const se = mesh.userData.stateElapsed;
    const blend = Math.min(1, dt * 10);

    // Auto-return to IDLE when timed state finishes
    if (mesh.userData.stateDuration > 0 && se >= mesh.userData.stateDuration) {
      mesh.userData.state = 'IDLE';
      mesh.userData.stateDuration = 0;
      mesh.userData.stateElapsed = 0;
    }

    switch (state) {
      case 'IDLE': {
        const breath = Math.sin(t * 2.4) * 0.025;
        rig.body.position.y = lerp(rig.body.position.y, 0.12 + breath, blend);
        rig.body.rotation.x = lerp(rig.body.rotation.x, 0, blend);
        rig.body.rotation.z = lerp(rig.body.rotation.z, 0, blend);
        rig.leftLeg.rotation.x = lerp(rig.leftLeg.rotation.x, 0, blend);
        rig.rightLeg.rotation.x = lerp(rig.rightLeg.rotation.x, 0, blend);
        rig.leftArmPivot.rotation.x = lerp(rig.leftArmPivot.rotation.x, Math.sin(t * 2.4) * 0.08, blend);
        rig.rightArmPivot.rotation.x = lerp(rig.rightArmPivot.rotation.x, -0.22 + Math.sin(t * 2.4) * 0.08, blend);
        rig.rightArmPivot.rotation.z = lerp(rig.rightArmPivot.rotation.z, -0.1, blend);
        break;
      }

      case 'WALKING':
      case 'RUNNING':
      case 'RETURNING_HOME': {
        const speed = state === 'RUNNING' ? 14 : 9.5;
        const swing = state === 'RUNNING' ? 0.85 : 0.55;
        const cycle = t * speed;
        rig.leftLeg.rotation.x = Math.sin(cycle) * swing;
        rig.rightLeg.rotation.x = -Math.sin(cycle) * swing;
        rig.leftArmPivot.rotation.x = -Math.sin(cycle) * (swing * 0.8);
        rig.rightArmPivot.rotation.x = Math.sin(cycle) * (swing * 0.45) - 0.25;
        rig.body.position.y = 0.12 + Math.abs(Math.sin(cycle)) * 0.07;
        rig.body.rotation.x = lerp(rig.body.rotation.x, 0.12, blend);
        rig.body.rotation.z = Math.sin(cycle) * 0.05;
        break;
      }

      case 'ATTACKING': {
        // Weapon-specific stylized strike
        const p = Math.min(1, se / 0.55);
        if (color === 'red') {
          // Heavy Hammer overhead raise -> slam
          const angle = p < 0.45 ? lerp(-0.3, -2.4, p / 0.45) : lerp(-2.4, 0.65, (p - 0.45) / 0.55);
          rig.rightArmPivot.rotation.x = angle;
          rig.body.rotation.x = p < 0.45 ? -0.15 : 0.28;
        } else if (color === 'green') {
          // Sword horizontal slash
          rig.rightArmPivot.rotation.x = -0.8;
          rig.rightArmPivot.rotation.z = lerp(-1.2, 1.1, p);
          rig.body.rotation.x = 0.15;
        } else if (color === 'blue') {
          // Ice staff raise & pulse
          rig.rightArmPivot.rotation.x = lerp(-0.3, -1.9, Math.sin(p * Math.PI));
          rig.leftArmPivot.rotation.x = lerp(0, -1.1, Math.sin(p * Math.PI));
          rig.body.position.y = 0.12 + Math.sin(p * Math.PI) * 0.08;
        } else {
          // Fire blade dramatic thrust
          rig.rightArmPivot.rotation.x = lerp(-0.4, -1.6, Math.sin(p * Math.PI));
          rig.body.position.y = 0.12 + Math.sin(p * Math.PI) * 0.1;
          rig.body.rotation.x = Math.sin(p * Math.PI) * 0.2;
        }
        break;
      }

      case 'FROZEN': {
        // Brief frost shiver
        rig.body.rotation.z = Math.sin(t * 40) * 0.05;
        rig.rightArmPivot.rotation.x = -0.5;
        rig.leftArmPivot.rotation.x = -0.5;
        break;
      }

      case 'VICTORY': {
        // Cheerful bounce & weapon salute
        rig.body.position.y = 0.12 + Math.abs(Math.sin(t * 7.5)) * 0.22;
        rig.rightArmPivot.rotation.x = -2.2 + Math.sin(t * 10) * 0.25;
        rig.leftArmPivot.rotation.x = -1.8 - Math.sin(t * 10) * 0.25;
        rig.body.rotation.z = Math.sin(t * 7.5) * 0.08;
        break;
      }

      case 'DEFEAT':
      case 'HIT_REACTION': {
        // Harmless stylized knockback tilt
        rig.body.rotation.x = lerp(rig.body.rotation.x, -0.45, blend);
        rig.body.position.y = lerp(rig.body.position.y, 0.08, blend);
        rig.leftArmPivot.rotation.x = lerp(rig.leftArmPivot.rotation.x, -0.9, blend);
        rig.rightArmPivot.rotation.x = lerp(rig.rightArmPivot.rotation.x, -0.9, blend);
        break;
      }

      default:
        resetPose(rig, blend);
    }
  }

  global.WarriorAnimController3D = {
    VALID_STATES,
    setState,
    updateWarrior
  };
})(typeof window !== 'undefined' ? window : globalThis);
