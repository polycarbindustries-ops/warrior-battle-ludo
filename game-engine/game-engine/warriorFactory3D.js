/**
 * Warrior Battle Ludo — Module 2: Ultra-Crisp 3D Warrior Factory & 3D Royal Crown
 * Fixes:
 * - Bug #4: Real metallic 3D Royal Crown (replaces tilted flat 2D paper PNG)
 * - Bug #5: Properly scaled, sharp PBR warriors aligned to cell center
 * - Bug #8: Removes brown circular pedestal base; adds articulated visible legs & feet
 */
(function (global) {
  const COLOR_PALETTE = {
    red:    { primary: 0xe53935, secondary: 0x7f1d1d, accent: 0xfde047, metal: 0xcbd5e1, glow: 0xff5252 },
    green:  { primary: 0x2e7d32, secondary: 0x14532d, accent: 0x86efac, metal: 0xd1fae5, glow: 0x4ade80 },
    yellow: { primary: 0xf59e0b, secondary: 0x92400e, accent: 0xfef08a, metal: 0xfde68a, glow: 0xfbbf24 },
    blue:   { primary: 0x1e88e5, secondary: 0x1e3a8a, accent: 0x7dd3fc, metal: 0xe0f2fe, glow: 0x38bdf8 }
  };

  function makePBR(color, roughness = 0.35, metalness = 0.45, emissive = 0x000000, emissiveIntensity = 0) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      emissive,
      emissiveIntensity
    });
  }

  /**
   * Creates an articulated 3D warrior with NO circular brown pedestal base.
   * Feet rest cleanly at local y = 0 for exact board surface contact.
   */
  function createWarrior(color = 'red') {
    const cKey = (color || 'red').toLowerCase();
    const pal = COLOR_PALETTE[cKey] || COLOR_PALETTE.red;

    const root = new THREE.Group();
    root.name = `warrior_${cKey}`;

    const armorMat = makePBR(pal.primary, 0.32, 0.55);
    const darkMat = makePBR(pal.secondary, 0.5, 0.35);
    const skinMat = makePBR(0xf1c27d, 0.65, 0.05);
    const metalMat = makePBR(pal.metal, 0.22, 0.85);
    const accentMat = makePBR(pal.accent, 0.25, 0.7, pal.glow, 0.35);

    // Subtle soft contact shadow on board (NOT a thick brown circular pedestal)
    const shadowGeo = new THREE.CircleGeometry(0.18, 20);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0x000000,
      transparent: true,
      opacity: 0.28,
      depthWrite: false
    });
    const contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = 0.004;
    root.add(contactShadow);

    // Body rig container (moves slightly for breathing/bobbing)
    const bodyRig = new THREE.Group();
    bodyRig.name = 'bodyRig';
    root.add(bodyRig);

    // ===== ARTICULATED LEGS & FEET (Visible walking cycle) =====
    function buildLeg(xOffset, name) {
      const legPivot = new THREE.Group();
      legPivot.name = name;
      legPivot.position.set(xOffset, 0.28, 0);

      // Thigh + shin
      const legMesh = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.24, 0.09), darkMat);
      legMesh.position.y = -0.12;
      legMesh.castShadow = true;
      legPivot.add(legMesh);

      // Boot / foot resting at y = 0 in root space
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.06, 0.14), metalMat);
      boot.position.set(0, -0.25, 0.025);
      boot.castShadow = true;
      legPivot.add(boot);

      return legPivot;
    }

    const leftLeg = buildLeg(-0.075, 'leftLeg');
    const rightLeg = buildLeg(0.075, 'rightLeg');
    bodyRig.add(leftLeg);
    bodyRig.add(rightLeg);

    // ===== TORSO & ARMOR =====
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.28, 0.16), armorMat);
    torso.position.y = 0.42;
    torso.castShadow = true;
    bodyRig.add(torso);

    // Chest plate accent
    const chestPlate = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.175), metalMat);
    chestPlate.position.set(0, 0.44, 0.005);
    bodyRig.add(chestPlate);

    // Belt
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.045, 0.17), accentMat);
    belt.position.y = 0.29;
    bodyRig.add(belt);

    // Shoulder pads
    [-0.17, 0.17].forEach((sx) => {
      const pad = new THREE.Mesh(new THREE.SphereGeometry(0.07, 12, 10), metalMat);
      pad.position.set(sx, 0.53, 0);
      pad.scale.set(1, 0.85, 1.1);
      pad.castShadow = true;
      bodyRig.add(pad);
    });

    // ===== HEAD & HELMET =====
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.105, 16, 14), skinMat);
    head.position.y = 0.67;
    head.castShadow = true;
    bodyRig.add(head);

    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.115, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
      armorMat
    );
    helmet.position.y = 0.68;
    helmet.castShadow = true;
    bodyRig.add(helmet);

    // Visor crest
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.09, 0.16), accentMat);
    crest.position.set(0, 0.78, -0.01);
    bodyRig.add(crest);

    // ===== ARTICULATED ARMS =====
    function buildArm(xOffset, name) {
      const armPivot = new THREE.Group();
      armPivot.name = name;
      armPivot.position.set(xOffset, 0.52, 0);

      const armMesh = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.22, 0.075), armorMat);
      armMesh.position.y = -0.10;
      armMesh.castShadow = true;
      armPivot.add(armMesh);

      const gauntlet = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.06, 0.08), metalMat);
      gauntlet.position.y = -0.20;
      armPivot.add(gauntlet);

      return armPivot;
    }

    const leftArm = buildArm(-0.18, 'leftArm');
    const rightArm = buildArm(0.18, 'rightArm');
    bodyRig.add(leftArm);
    bodyRig.add(rightArm);

    // ===== UNIQUE WARRIOR WEAPON (Attached to rightArm) =====
    const weaponPivot = new THREE.Group();
    weaponPivot.name = 'weaponPivot';
    weaponPivot.position.set(0, -0.20, 0.06);
    rightArm.add(weaponPivot);

    if (cKey === 'red') {
      // War Hammer
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 8), darkMat);
      handle.rotation.x = Math.PI / 2;
      handle.position.z = 0.14;
      weaponPivot.add(handle);

      const headHammer = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.11), metalMat);
      headHammer.position.z = 0.34;
      headHammer.castShadow = true;
      weaponPivot.add(headHammer);
    } else if (cKey === 'green') {
      // Emerald Sword
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.42, 0.06), metalMat);
      blade.position.y = 0.2;
      blade.castShadow = true;
      weaponPivot.add(blade);

      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.03, 0.04), accentMat);
      guard.position.y = 0.02;
      weaponPivot.add(guard);
    } else if (cKey === 'blue') {
      // Ice Crystal Staff
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.48, 8), metalMat);
      staff.position.y = 0.16;
      weaponPivot.add(staff);

      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.075, 0),
        makePBR(0x7dd3fc, 0.15, 0.3, 0x38bdf8, 0.65)
      );
      crystal.position.y = 0.43;
      weaponPivot.add(crystal);
    } else {
      // Fire Blade
      const fBlade = new THREE.Mesh(
        new THREE.BoxGeometry(0.035, 0.42, 0.065),
        makePBR(0xfbbf24, 0.2, 0.6, 0xf97316, 0.7)
      );
      fBlade.position.y = 0.21;
      weaponPivot.add(fBlade);

      const fGuard = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.035, 0.045), darkMat);
      fGuard.position.y = 0.02;
      weaponPivot.add(fGuard);
    }

    // Compact, crisp scale so warriors fit cleanly inside a single Ludo cell
    root.scale.set(0.88, 0.88, 0.88);

    root.userData = {
      color: cKey,
      rig: { bodyRig, leftLeg, rightLeg, leftArm, rightArm, weaponPivot, contactShadow },
      animState: 'idle',
      animTime: Math.random() * 6
    };

    return root;
  }

  /**
   * Bug #4 Fix: Real metallic 3D Royal Crown (upright, centered, no flat paper flip)
   */
  function createCrown3D() {
    const crown = new THREE.Group();
    crown.name = 'royal_crown_3d';

    const goldMat = makePBR(0xfbbf24, 0.18, 0.92, 0xb45309, 0.18);
    const velvetMat = makePBR(0x991b1b, 0.85, 0.05);

    // Base ring
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.40, 0.20, 24, 1, true), goldMat);
    band.position.y = 0.10;
    crown.add(band);

    // Rim torus
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.40, 0.035, 10, 24), goldMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.02;
    crown.add(rim);

    // Velvet inner cushion
    const cushion = new THREE.Mesh(new THREE.SphereGeometry(0.37, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), velvetMat);
    cushion.position.y = 0.08;
    crown.add(cushion);

    // 6 Upright crown spikes + pearls + jewels
    const jewelColors = [0xef4444, 0x22c55e, 0x3b82f6, 0xef4444, 0x22c55e, 0x3b82f6];
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2;
      const sx = Math.cos(angle) * 0.44;
      const sz = Math.sin(angle) * 0.44;

      const spike = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.28, 6), goldMat);
      spike.position.set(sx, 0.30, sz);
      crown.add(spike);

      const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), makePBR(0xfef9c3, 0.2, 0.4));
      pearl.position.set(sx, 0.45, sz);
      crown.add(pearl);

      const jewel = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.045, 0),
        makePBR(jewelColors[i], 0.1, 0.2, jewelColors[i], 0.5)
      );
      jewel.position.set(Math.cos(angle) * 0.445, 0.10, Math.sin(angle) * 0.445);
      crown.add(jewel);
    }

    // Center top finial
    const topCross = new THREE.Mesh(new THREE.SphereGeometry(0.065, 12, 12), goldMat);
    topCross.position.y = 0.46;
    crown.add(topCross);

    return crown;
  }

  global.WarriorFactory3D = {
    createWarrior,
    createCrown3D,
    COLOR_PALETTE
  };
})(typeof window !== 'undefined' ? window : globalThis);
