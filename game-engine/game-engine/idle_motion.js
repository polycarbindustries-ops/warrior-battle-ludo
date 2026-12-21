/**
 * Warrior Battle Ludo - Randomized Human Idle Motion Controller
 * Applies organic breathing, weight shift, look-around, and weapon flourishes
 * to each token independently while standing on the board.
 */

const IDLE_ACTIONS = {
  hammer_titan: ['heavy_breathe', 'shoulder_roll', 'hammer_tap', 'head_scan'],
  blade_master: ['agile_sway', 'katana_twirl', 'crouch_bounce', 'head_scan'],
  fire_mage:    ['hover_bob', 'staff_pulse', 'flame_conjure', 'halo_tilt'],
  frost_knight: ['royal_breathe', 'sword_balance', 'cape_flutter', 'shield_check']
};

export class IdleMotionController {
  constructor() {
    this.tokenStates = new Map();
  }

  registerToken(tokenId, warriorId) {
    const now = performance.now();
    this.tokenStates.set(tokenId, {
      warriorId,
      phaseOffset: Math.random() * Math.PI * 2,
      breatheSpeed: 1.4 + Math.random() * 0.5,
      currentAction: 'breathe',
      actionStart: now,
      actionDuration: 1200,
      nextActionAt: now + 2000 + Math.random() * 5000,
      lookAngle: 0
    });
  }

  getTransform(tokenId, nowMs = performance.now()) {
    const s = this.tokenStates.get(tokenId);
    if (!s) return { yOffset: 0, scaleY: 1, scaleX: 1, rotZ: 0, lookAngle: 0, action: 'breathe' };

    const t = (nowMs / 1000) * s.breatheSpeed + s.phaseOffset;

    let yOffset = Math.sin(t) * (s.warriorId === 'fire_mage' ? 4.5 : 1.2);
    let scaleY = 1 + Math.sin(t) * 0.022;
    let scaleX = 1 - Math.sin(t) * 0.012;
    let rotZ = Math.sin(t * 0.5) * 0.018;

    if (nowMs >= s.nextActionAt) {
      const pool = IDLE_ACTIONS[s.warriorId] || ['heavy_breathe'];
      s.currentAction = pool[Math.floor(Math.random() * pool.length)];
      s.actionStart = nowMs;
      s.actionDuration = 900 + Math.random() * 600;
      s.nextActionAt = nowMs + 3000 + Math.random() * 5500;
      s.lookAngle = (Math.random() - 0.5) * 0.35;
    }

    const elapsed = nowMs - s.actionStart;
    if (s.currentAction !== 'breathe' && elapsed < s.actionDuration) {
      const p = elapsed / s.actionDuration;
      const curve = Math.sin(p * Math.PI);

      switch (s.currentAction) {
        case 'hammer_tap':
          rotZ += curve * 0.09;
          yOffset -= curve * 2.5;
          break;
        case 'shoulder_roll':
        case 'crouch_bounce':
          scaleY -= curve * 0.05;
          scaleX += curve * 0.03;
          break;
        case 'katana_twirl':
        case 'sword_balance':
          rotZ += Math.sin(p * Math.PI * 2) * 0.08;
          break;
        case 'flame_conjure':
        case 'staff_pulse':
          yOffset += curve * 3.5;
          scaleY += curve * 0.03;
          break;
        case 'head_scan':
          rotZ += curve * s.lookAngle * 0.3;
          break;
        default:
          break;
      }
    } else {
      s.currentAction = 'breathe';
    }

    return {
      yOffset: Number(yOffset.toFixed(2)),
      scaleX: Number(scaleX.toFixed(4)),
      scaleY: Number(scaleY.toFixed(4)),
      rotZ: Number(rotZ.toFixed(4)),
      lookAngle: s.currentAction === 'head_scan' ? s.lookAngle : 0,
      action: s.currentAction
    };
  }
}
