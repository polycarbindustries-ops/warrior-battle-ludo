/**
 * threeSceneManager.js
 * Mounts a transparent Three.js WebGL canvas directly over #boardWrap
 * with proper lighting, camera aligned to BOARD_WORLD_SIZE = 15,
 * and exposes window.ThreeSceneManager & window.warriorScene3D.
 */
(function (global) {
  'use strict';

  const BOARD_WORLD_SIZE = 15;
  let scene = null;
  let camera = null;
  let renderer = null;
  let container = null;
  let rafId = null;
  let initialized = false;

  function init() {
    if (initialized) return;
    if (typeof global.THREE === 'undefined') {
      console.warn('[ThreeSceneManager] THREE not loaded yet, retrying...');
      setTimeout(init, 200);
      return;
    }

    container = document.getElementById('boardWrap');
    if (!container) {
      setTimeout(init, 200);
      return;
    }

    initialized = true;

    scene = new THREE.Scene();
    global.warriorScene3D = scene;

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 360;

    // Perspective camera framed so [-7.5 .. +7.5] fills the board
    camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 100);
    updateCameraAngle();

    renderer = new THREE.WebGLRenderer({
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });
    renderer.setPixelRatio(Math.min(global.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.setClearColor(0x000000, 0);
    if (THREE.sRGBEncoding) {
      renderer.outputEncoding = THREE.sRGBEncoding;
    }

    const canvas = renderer.domElement;
    canvas.id = 'threeWarriorsCanvas';
    canvas.style.position = 'absolute';
    canvas.style.inset = '0';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.pointerEvents = 'none';
    canvas.style.zIndex = '25';
    canvas.style.borderRadius = '18px';

    container.appendChild(canvas);

    // Bright, crisp lighting so Mixamo FBX warriors look sharp
    const hemiLight = new THREE.HemisphereLight(0xffffff, 0x334155, 1.35);
    hemiLight.position.set(0, 20, 0);
    scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.25);
    dirLight.position.set(8, 18, 12);
    scene.add(dirLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.65);
    rimLight.position.set(-10, 12, -10);
    scene.add(rimLight);

    global.addEventListener('resize', resize);
    if (typeof ResizeObserver === 'function') {
      const ro = new ResizeObserver(resize);
      ro.observe(container);
    }

    startRenderLoop();
    console.log('[ThreeSceneManager] Scene & canvas mounted successfully.');
  }

  function updateCameraAngle() {
    if (!camera) return;
    const isIso = container && container.classList.contains('iso-3d');
    if (isIso) {
      camera.position.set(0, 16.5, 11.5);
    } else {
      camera.position.set(0, 20.5, 4.2);
    }
    camera.lookAt(0, 0, 0);
  }

  function resize() {
    if (!container || !renderer || !camera) return;
    const width = container.clientWidth;
    const height = container.clientHeight;
    if (width <= 0 || height <= 0) return;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height);
    updateCameraAngle();
  }

  function startRenderLoop() {
    if (rafId !== null) return;
    function render() {
      rafId = requestAnimationFrame(render);
      if (!renderer || !scene || !camera) return;

      // Keep canvas synced when #boardWrap becomes visible or toggles 2D/3D
      if (container && container.clientWidth > 0 && renderer.domElement.width === 0) {
        resize();
      }
      updateCameraAngle();
      renderer.render(scene, camera);
    }
    render();
  }

  global.ThreeSceneManager = {
    getScene: () => scene,
    getCamera: () => camera,
    getRenderer: () => renderer,
    resize,
    updateCameraAngle,
    BOARD_WORLD_SIZE
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init, { once: true });
  } else {
    init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
