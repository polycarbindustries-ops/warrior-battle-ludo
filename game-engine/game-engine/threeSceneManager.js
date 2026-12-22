/**
 * Warrior Battle Ludo — 3D Upgrade Module 1: SceneManager
 * Creates a transparent Three.js WebGL overlay aligned with the existing Ludo board.
 * Safe fallback if WebGL is unavailable on low-end devices.
 */
(function (global) {
  let scene = null;
  let camera = null;
  let renderer = null;
  let canvas = null;
  let rafId = null;
  let isReady = false;
  const updateCallbacks = [];

  function hasWebGL() {
    try {
      const c = document.createElement('canvas');
      return !!(global.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
    } catch (e) {
      return false;
    }
  }

  function loadThreeJS(onLoaded) {
    if (global.THREE) return onLoaded();
    const existing = document.getElementById('wbl-three-cdn');
    if (existing) {
      existing.addEventListener('load', onLoaded);
      return;
    }
    const script = document.createElement('script');
    script.id = 'wbl-three-cdn';
    script.src = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js';
    script.async = true;
    script.onload = onLoaded;
    script.onerror = () => console.warn('[Warrior3D] Three.js load failed; using 2D fallback.');
    document.head.appendChild(script);
  }

  function findBoardElement() {
    return document.querySelector('#board, .board, #ludo-board, .ludo-board, [class*="board-wrap"]');
  }

  function syncCanvasToBoard() {
    if (!canvas || !renderer || !camera) return;
    const board = findBoardElement();
    const lobby = document.getElementById('wbl-lobby');
    const inGame = lobby ? lobby.classList.contains('wbl-hidden') : true;

    if (!board || !inGame || document.hidden) {
      canvas.style.display = 'none';
      return;
    }

    const rect = board.getBoundingClientRect();
    if (rect.width < 50 || rect.height < 50) return;

    canvas.style.display = 'block';
    canvas.style.left = `${rect.left}px`;
    canvas.style.top = `${rect.top}px`;
    canvas.style.width = `${rect.width}px`;
    canvas.style.height = `${rect.height}px`;

    const dpr = Math.min(global.devicePixelRatio || 1, 2); // Android battery friendly
    renderer.setPixelRatio(dpr);
    renderer.setSize(rect.width, rect.height, false);
    camera.aspect = rect.width / rect.height;
    camera.updateProjectionMatrix();
  }

  function setupLighting(THREE) {
    // Soft ambient light for clear miniature visibility
    const ambient = new THREE.AmbientLight(0xffffff, 0.85);
    scene.add(ambient);

    // Royal warm key light
    const keyLight = new THREE.DirectionalLight(0xfff1c1, 1.35);
    keyLight.position.set(6, 12, 8);
    scene.add(keyLight);

    // Cool rim light for metallic armour pop
    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.65);
    rimLight.position.set(-7, 6, -6);
    scene.add(rimLight);
  }

  function animate() {
    rafId = requestAnimationFrame(animate);
    if (!isReady || !renderer || !scene || !camera) return;
    if (document.hidden) return;

    const dt = Math.min(clockDelta(), 0.05);
    for (let i = 0; i < updateCallbacks.length; i++) {
      try { updateCallbacks[i](dt); } catch (e) {}
    }
    renderer.render(scene, camera);
  }

  let lastTime = performance.now();
  function clockDelta() {
    const now = performance.now();
    const dt = (now - lastTime) / 1000;
    lastTime = now;
    return dt;
  }

  function initScene() {
    if (isReady) return;
    if (!hasWebGL()) {
      console.warn('[Warrior3D] WebGL not supported; keeping 2D warriors.');
      return;
    }

    loadThreeJS(() => {
      const THREE = global.THREE;
      if (!THREE || isReady) return;

      scene = new THREE.Scene();

      // Orthographic-feel top-angled camera tailored for Ludo board
      camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
      camera.position.set(0, 14, 10);
      camera.lookAt(0, 0, 0);

      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance'
      });
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;

      canvas = renderer.domElement;
      canvas.id = 'wbl-three-overlay';
      canvas.style.cssText = 'position:fixed;pointer-events:none;z-index:9950;display:none;';
      document.body.appendChild(canvas);

      setupLighting(THREE);
      syncCanvasToBoard();

      window.addEventListener('resize', syncCanvasToBoard);
      window.addEventListener('scroll', syncCanvasToBoard, true);
      setInterval(syncCanvasToBoard, 600);

      isReady = true;
      lastTime = performance.now();
      animate();
    });
  }

  // Convert normalized board percent (0–100) to 3D world coords
  function boardPctToWorld(leftPct, topPct) {
    const boardSpan = 10; // 10x10 3D unit board
    const x = ((leftPct / 100) - 0.5) * boardSpan;
    const z = ((topPct / 100) - 0.5) * boardSpan;
    return { x, y: 0, z };
  }

  global.Warrior3DScene = {
    init: initScene,
    isReady: () => isReady,
    getScene: () => scene,
    getCamera: () => camera,
    getRenderer: () => renderer,
    boardPctToWorld,
    syncCanvasToBoard,
    onUpdate: (fn) => {
      if (typeof fn === 'function') updateCallbacks.push(fn);
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initScene);
  } else {
    initScene();
  }
})(typeof window !== 'undefined' ? window : globalThis);
