import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { GRAPHICS_PRESETS, SHIFT_END_MIN, SHIFT_START_MIN } from '../core/config.js';

export function createSceneManager(canvas, initialQuality = 'medium') {
  const preset = GRAPHICS_PRESETS[initialQuality] || GRAPHICS_PRESETS.medium;

  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: preset.antialias,
    powerPreference: 'high-performance'
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, preset.pixelRatio));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = preset.shadows;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.24;

  const scene = new THREE.Scene();

  // PMREMGenerator + RoomEnvironment for crisp wet/metallic reflections (puddles, helmet, paint)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTex;
  scene.environmentIntensity = 0.28;

  const nightBg = new THREE.Color('#070c16');
  const dawnBg = new THREE.Color('#2d3859');
  const horrorBg = new THREE.Color('#1c060b');
  const flashBg = new THREE.Color('#b8d0ff');

  scene.background = nightBg.clone();
  const fog = new THREE.FogExp2('#080d18', preset.fogDensity);
  scene.fog = fog;

  const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.25, 950);
  camera.position.set(0, 4.5, 13);

  // Night Sky Dome: Moon + twinkling starfield
  const starGeo = new THREE.BufferGeometry();
  const starCount = 420;
  const starPos = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2;
    const phi = Math.random() * Math.PI * 0.42;
    const rad = 680;
    starPos[i * 3] = Math.sin(phi) * Math.cos(theta) * rad;
    starPos[i * 3 + 1] = Math.cos(phi) * rad;
    starPos[i * 3 + 2] = Math.sin(phi) * Math.sin(theta) * rad;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
  const starMat = new THREE.PointsMaterial({
    color: '#dbeafe',
    size: 1.05,
    transparent: true,
    opacity: 0.72,
    fog: false
  });
  const stars = new THREE.Points(starGeo, starMat);
  scene.add(stars);

  // Glowing Moon disc
  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(7.5, 24, 24),
    new THREE.MeshBasicMaterial({ color: '#e2ecff', fog: false })
  );
  moonMesh.position.set(-280, 260, -480);
  scene.add(moonMesh);

  // Ambient night hemisphere light that shifts smoothly toward dawn
  const hemiLight = new THREE.HemisphereLight('#436399', '#121824', 0.68);
  scene.add(hemiLight);

  // Subtle moonlight directional light with soft shadows
  const moonLight = new THREE.DirectionalLight('#a8c7f7', 0.62);
  moonLight.position.set(-55, 85, -45);
  moonLight.castShadow = preset.shadows;
  moonLight.shadow.mapSize.set(preset.shadowSize, preset.shadowSize);
  moonLight.shadow.camera.near = 10;
  moonLight.shadow.camera.far = 210;
  const d = 95;
  moonLight.shadow.camera.left = -d;
  moonLight.shadow.camera.right = d;
  moonLight.shadow.camera.top = d;
  moonLight.shadow.camera.bottom = -d;
  moonLight.shadow.bias = -0.0005;
  scene.add(moonLight);

  // Dynamic Lightning flash light
  const lightningLight = new THREE.DirectionalLight('#dbeafe', 0);
  lightningLight.position.set(40, 110, -25);
  scene.add(lightningLight);
  let flashIntensity = 0;

  // Real Post-Processing: EffectComposer + UnrealBloomPass
  const composer = new EffectComposer(renderer);
  const renderPass = new RenderPass(scene, camera);
  composer.addPass(renderPass);
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(window.innerWidth, window.innerHeight),
    0.42,
    0.55,
    0.72
  );
  composer.addPass(bloomPass);

  let currentPreset = preset;
  let useBloom = initialQuality !== 'low';

  // Live visual tuning overrides (controlled via lil-gui dev panel, toggle with F2)
  const debugOverrides = {
    fogMult: 1.0,
    bloomStrength: 0.38,
    bloomThreshold: 0.72,
    exposure: 1.24,
    envIntensity: 0.28
  };

  function triggerLightning() {
    flashIntensity = 1.0;
  }

  function applyQuality(qualityKey) {
    const p = GRAPHICS_PRESETS[qualityKey] || GRAPHICS_PRESETS.medium;
    currentPreset = p;
    useBloom = qualityKey !== 'low';
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, p.pixelRatio));
    composer.setPixelRatio(Math.min(window.devicePixelRatio || 1, p.pixelRatio));
    renderer.shadowMap.enabled = p.shadows;
    moonLight.castShadow = p.shadows;
    if (moonLight.shadow.map) {
      moonLight.shadow.map.dispose();
      moonLight.shadow.map = null;
    }
    moonLight.shadow.mapSize.set(p.shadowSize, p.shadowSize);
    renderer.shadowMap.needsUpdate = true;
  }

  function updateAtmosphere(clockMinutes, horrorLevel, dt = 0.016, extraFog = 0) {
    const progress = THREE.MathUtils.clamp(
      (clockMinutes - SHIFT_START_MIN) / (SHIFT_END_MIN - SHIFT_START_MIN),
      0,
      1
    );
    const dawn = THREE.MathUtils.smoothstep(progress, 0.55, 1.0);

    // Decay lightning flash rapidly for realistic double-flicker feel
    if (flashIntensity > 0.01) {
      flashIntensity = Math.max(0, flashIntensity - dt * 2.8);
    }
    lightningLight.intensity = flashIntensity * 4.5;

    const bg = nightBg.clone().lerp(dawnBg, dawn);
    if (horrorLevel > 0.01) {
      bg.lerp(horrorBg, horrorLevel * 0.72);
    }
    if (flashIntensity > 0.02) {
      bg.lerp(flashBg, flashIntensity * 0.55);
    }
    scene.background.copy(bg);
    fog.color.copy(bg);

    const targetDensity = (currentPreset.fogDensity + extraFog + horrorLevel * 0.021 - dawn * 0.004) * debugOverrides.fogMult;
    fog.density = THREE.MathUtils.lerp(fog.density, Math.max(0.004, targetDensity), 0.04);

    renderer.toneMappingExposure = debugOverrides.exposure;
    scene.environmentIntensity = debugOverrides.envIntensity;
    hemiLight.intensity = 0.68 + dawn * 0.58 - horrorLevel * 0.22 + flashIntensity * 1.4;
    hemiLight.color.set('#436399').lerp(new THREE.Color('#fb923c'), dawn * 0.48);
    moonLight.intensity = 0.62 + dawn * 0.55;
    starMat.opacity = Math.max(0.1, 0.72 - dawn * 0.58 - horrorLevel * 0.35);
    bloomPass.strength = debugOverrides.bloomStrength + horrorLevel * 0.28 + flashIntensity * 0.2;
    bloomPass.threshold = debugOverrides.bloomThreshold;
  }

  function renderFrame() {
    if (useBloom) {
      composer.render();
    } else {
      renderer.render(scene, camera);
    }
  }

  function handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
    bloomPass.setSize(w, h);
  }

  window.addEventListener('resize', handleResize);

  return {
    renderer,
    scene,
    camera,
    fog,
    hemiLight,
    moonLight,
    bloomPass,
    debugOverrides,
    triggerLightning,
    applyQuality,
    updateAtmosphere,
    renderFrame,
    getCurrentPreset: () => currentPreset,
    dispose() {
      window.removeEventListener('resize', handleResize);
      pmrem.dispose();
      envTex.dispose();
      composer.dispose();
      renderer.dispose();
    }
  };
}
