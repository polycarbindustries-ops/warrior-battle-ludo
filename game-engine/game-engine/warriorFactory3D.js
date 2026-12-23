/**
 * warriorFactory3D.js
 * Loads 1 shared Mixamo humanoid FBX (Mutant Punch.fbx) + animations
 * (Happy Idle.fbx, Walking.fbx) from assets/characters/,
 * clones via SkeletonUtils, and applies Red/Green/Yellow/Blue team colors.
 */
(function (global) {
  const BASE_PATH = 'assets/characters/';
  const FILES = {
    model: BASE_PATH + 'Mutant%20Punch.fbx',
    idle: BASE_PATH + 'Happy%20Idle.fbx',
    walk: BASE_PATH + 'Walking.fbx',
    punch: BASE_PATH + 'Mutant%20Punch.fbx'
  };

  const TEAM_COLORS = {
    red:    { main: 0xe11d48, emissive: 0x450a0a },
    green:  { main: 0x16a34a, emissive: 0x052e16 },
    yellow: { main: 0xeab308, emissive: 0x422006 },
    blue:   { main: 0x2563eb, emissive: 0x172554 }
  };

  let _loadPromise = null;
  let _cached = null;

  function ensureLoader() {
    return typeof THREE !== 'undefined' && typeof THREE.FBXLoader === 'function';
  }

  function loadFBX(loader, url) {
    return new Promise((resolve, reject) => {
      loader.load(url, resolve, undefined, reject);
    });
  }

  async function loadSharedAssets() {
    if (_cached) return _cached;
    if (_loadPromise) return _loadPromise;

    if (!ensureLoader()) {
      console.warn('[WarriorFactory3D] THREE.FBXLoader not found.');
      return null;
    }

    const loader = new THREE.FBXLoader();
    _loadPromise = Promise.all([
      loadFBX(loader, FILES.model),
      loadFBX(loader, FILES.idle).catch(() => null),
      loadFBX(loader, FILES.walk).catch(() => null)
    ])
      .then(([baseModel, idleObj, walkObj]) => {
        const clips = {
          idle: (idleObj && idleObj.animations && idleObj.animations[0]) || null,
          walk: (walkObj && walkObj.animations && walkObj.animations[0]) || null,
          punch: (baseModel && baseModel.animations && baseModel.animations[0]) || null
        };

        // Normalize base model scale (~1.0 unit tall) & ground feet at Y=0
        const box = new THREE.Box3().setFromObject(baseModel);
        const size = new THREE.Vector3();
        box.getSize(size);
        const targetHeight = 1.05;
        const scale = size.y > 0 ? targetHeight / size.y : 0.01;
        baseModel.scale.setScalar(scale);

        baseModel.updateMatrixWorld(true);
        const scaledBox = new THREE.Box3().setFromObject(baseModel);
        baseModel.position.y -= scaledBox.min.y;

        baseModel.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });

        _cached = { baseModel, clips, scale };
        console.log('[WarriorFactory3D] Loaded shared FBX:', {
          hasIdle: !!clips.idle,
          hasWalk: !!clips.walk,
          hasPunch: !!clips.punch
        });
        return _cached;
      })
      .catch((err) => {
        console.error('[WarriorFactory3D] Failed to load FBX assets:', err);
        _loadPromise = null;
        return null;
      });

    return _loadPromise;
  }

  function applyTeamColor(root, team) {
    const cfg = TEAM_COLORS[team] || TEAM_COLORS.red;
    root.traverse((child) => {
      if (!child.isMesh || !child.material) return;
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      const cloned = mats.map((m) => {
        const nm = m.clone();
        if (nm.color) nm.color.setHex(cfg.main);
        if (nm.emissive) nm.emissive.setHex(cfg.emissive);
        if ('roughness' in nm) nm.roughness = 0.42;
        if ('metalness' in nm) nm.metalness = 0.25;
        return nm;
      });
      child.material = Array.isArray(child.material) ? cloned : cloned[0];
    });
  }

  async function createWarrior(team) {
    const assets = await loadSharedAssets();
    if (!assets) return null;

    const clone = (THREE.SkeletonUtils && typeof THREE.SkeletonUtils.clone === 'function')
      ? THREE.SkeletonUtils.clone(assets.baseModel)
      : assets.baseModel.clone(true);

    clone.name = `warrior_${team}`;
    applyTeamColor(clone, team);

    const wrapper = new THREE.Group();
    wrapper.name = `warrior_wrap_${team}`;
    wrapper.add(clone);

    return {
      wrapper,
      model: clone,
      clips: assets.clips
    };
  }

  global.WarriorFactory3D = {
    loadSharedAssets,
    createWarrior,
    TEAM_COLORS
  };
})(window);
