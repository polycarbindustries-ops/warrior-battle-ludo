/**
 * Warrior Battle Ludo — 3D Upgrade Module 2: WarriorFactory3D
 * Builds articulated PBR 3D miniature warriors (Red Hammer, Green Sword,
 * Blue Ice Staff, Yellow Fire Blade) with removable/animatable limbs & weapons.
 */
(function (global) {
  const PALETTES = {
    red:    { armour: 0xdc2626, accent: 0xfbbf24, skin: 0xf5cba7, glow: 0xef4444, weapon: 'hammer' },
    green:  { armour: 0x16a34a, accent: 0xfde047, skin: 0xf5cba7, glow: 0x22c55e, weapon: 'sword' },
    blue:   { armour: 0x2563eb, accent: 0x7dd3fc, skin: 0xe0f2fe, glow: 0x38bdf8, weapon: 'ice' },
    yellow: { armour: 0xeab308, accent: 0xf97316, skin: 0xfde68a, glow: 0xfb923c, weapon: 'fire' }
  };

  function createWeapon(THREE, type, pal) {
    const group = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 });
    const handleMat = new THREE.MeshStandardMaterial({ color: 0x78350f, metalness: 0.2, roughness: 0.7 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: pal.glow, emissive: pal.glow, emissiveIntensity: 0.85, metalness: 0.4, roughness: 0.25
    });

    if (type === 'hammer') {
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 0.7, 8), handleMat);
      handle.position.y = 0.25;
      const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.16), metal);
      head.position.y = 0.6;
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.18), glowMat);
      band.position.y = 0.6;
      group.add(handle, head, band);
    } else if (type === 'sword') {
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 8), handleMat);
      hilt.position.y = 0.1;
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.06), new THREE.MeshStandardMaterial({ color: pal.accent, metalness: 0.8, roughness: 0.25 }));
      guard.position.y = 0.22;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.58, 0.02), metal);
      blade.position.y = 0.52;
      group.add(hilt, guard, blade);
    } else if (type === 'ice') {
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.85, 8), handleMat);
      staff.position.y = 0.35;
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), glowMat);
      crystal.position.y = 0.84;
      group.add(staff, crystal);
    } else {
      // Fire blade
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.22, 8), handleMat);
      hilt.position.y = 0.1;
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.06), new THREE.MeshStandardMaterial({ color: 0x9a3412, metalness: 0.6, roughness: 0.35 }));
      guard.position.y = 0.22;
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.6, 6), glowMat);
      flame.position.y = 0.54;
      group.add(hilt, guard, flame);
    }
    return group;
  }

  function createWarriorMesh(color) {
    const THREE = global.THREE;
    if (!THREE) return null;

    const c = (color || 'red').toLowerCase();
    const pal = PALETTES[c] || PALETTES.red;

    const root = new THREE.Group();
    root.userData.color = c;
    root.userData.state = 'IDLE';
    root.userData.animTime = Math.random() * Math.PI * 2;

    const armourMat = new THREE.MeshStandardMaterial({
      color: pal.armour, metalness: 0.65, roughness: 0.28
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: pal.accent, metalness: 0.85, roughness: 0.22
    });
    const skinMat = new THREE.MeshStandardMaterial({
      color: pal.skin, metalness: 0.1, roughness: 0.6
    });

    // Royal chess-piece base pedestal
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.38, 0.12, 20), accentMat);
    base.position.y = 0.06;
    root.add(base);

    // Body container (bobs up/down on walk/idle)
    const body = new THREE.Group();
    body.position.y = 0.12;
    root.add(body);

    // Legs (pivoted at hip for walking swing)
    const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.32, 10), armourMat);
    leftLeg.position.set(-0.1, 0.16, 0);
    const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.32, 10), armourMat);
    rightLeg.position.set(0.1, 0.16, 0);
    body.add(leftLeg, rightLeg);

    // Torso / Chestplate
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.38, 0.22), armourMat);
    torso.position.y = 0.48;
    const emblem = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.24), accentMat);
    emblem.position.y = 0.5;
    body.add(torso, emblem);

    // Head & Helmet
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 16, 16), skinMat);
    head.position.y = 0.82;
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.165, 16, 16, 0, Math.PI * 2, 0, Math.PI * 0.6), armourMat);
    helmet.position.y = 0.84;
    const crest = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.22), accentMat);
    crest.position.set(0, 1.0, -0.02);
    body.add(head, helmet, crest);

    // Left Arm (pivoted at shoulder)
    const leftArmPivot = new THREE.Group();
    leftArmPivot.position.set(-0.24, 0.62, 0);
    const leftArm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.34, 8), armourMat);
    leftArm.position.y = -0.14;
    leftArmPivot.add(leftArm);
    body.add(leftArmPivot);

    // Right Arm + Weapon (pivoted at shoulder)
    const rightArmPivot = new THREE.Group();
    rightArmPivot.position.set(0.24, 0.62, 0);
    const rightArm = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.34, 8), armourMat);
    rightArm.position.y = -0.14;
    const weapon = createWeapon(THREE, pal.weapon, pal);
    weapon.position.set(0, -0.26, 0.1);
    weapon.rotation.x = Math.PI * 0.25;
    rightArmPivot.add(rightArm, weapon);
    body.add(rightArmPivot);

    // Save rig references for animation controller
    root.userData.rig = { body, leftLeg, rightLeg, leftArmPivot, rightArmPivot, weapon };
    return root;
  }

  global.WarriorFactory3D = {
    PALETTES,
    createWarriorMesh
  };
})(typeof window !== 'undefined' ? window : globalThis);
