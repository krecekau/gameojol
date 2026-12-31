import * as THREE from 'three';
import { tryLoadGlbModel } from './assetLoader.js';

export function createAnomalySystem(scene) {
  // Eerie white-shrouded silhouette (bayangan/penampakan)
  const ghostGroup = new THREE.Group();
  const shroudMat = new THREE.MeshStandardMaterial({
    color: '#cbd5e1',
    emissive: '#1e1b2e',
    roughness: 0.9,
    transparent: true,
    opacity: 0.88
  });

  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 1.35, 6, 12), shroudMat);
  body.position.y = 1.05;
  ghostGroup.add(body);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), shroudMat);
  head.position.y = 2.02;
  ghostGroup.add(head);

  const eyeMat = new THREE.MeshBasicMaterial({ color: '#ff2b2b' });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), eyeMat);
  eyeL.position.set(-0.08, 2.04, 0.22);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.08;
  ghostGroup.add(eyeL, eyeR);

  const ghostLight = new THREE.PointLight('#ef4444', 6, 12, 2);
  ghostLight.position.set(0, 1.6, 0.4);
  ghostGroup.add(ghostLight);

  // Opsional: otomatis pakai public/models/ghost.glb jika sudah dibuat via Blender
  tryLoadGlbModel('./models/ghost.glb', { scale: 1 }).then((loaded) => {
    if (!loaded) return;
    body.visible = false;
    head.visible = false;
    eyeL.visible = false;
    eyeR.visible = false;
    ghostGroup.add(loaded.scene);
  });

  ghostGroup.visible = false;
  scene.add(ghostGroup);

  function triggerChase(player) {
    // Spawn behind/aside player so it chases realistically
    const angle = player.heading + Math.PI + (Math.random() - 0.5) * 0.9;
    ghostGroup.position.set(
      player.x + Math.sin(angle) * 14,
      0,
      player.z + Math.cos(angle) * 14
    );
    ghostGroup.visible = true;
  }

  function hide() {
    ghostGroup.visible = false;
  }

  function update(state, dt, timeSec, audio) {
    if (state.activeHorrorTimer > 0) {
      state.activeHorrorTimer = Math.max(0, state.activeHorrorTimer - dt);
      state.horrorLevel = Math.min(1, state.horrorLevel + dt * 1.4);

      if (state.chaseActive && ghostGroup.visible) {
        const dx = state.player.x - ghostGroup.position.x;
        const dz = state.player.z - ghostGroup.position.z;
        const dist = Math.hypot(dx, dz) || 0.1;

        const chaseSpeed = 10.5;
        ghostGroup.position.x += (dx / dist) * chaseSpeed * dt;
        ghostGroup.position.z += (dz / dist) * chaseSpeed * dt;
        ghostGroup.position.y = Math.sin(timeSec * 8) * 0.12;
        ghostGroup.lookAt(state.player.x, 0, state.player.z);

        // Phone signal & battery interference
        state.signalStrength = dist < 16 ? 0 : 1;
        state.battery = Math.max(5, state.battery - dt * 1.4);

        // Drain stamina when close
        if (dist < 4.5) {
          state.stamina = Math.max(0, state.stamina - dt * 16);
          state.fuel = Math.max(0, state.fuel - dt * 4);
        }

        if (audio) {
          audio.updateHorrorProximity(Math.max(0, 1 - dist / 24));
        }
      }

      if (state.activeHorrorTimer <= 0) {
        state.chaseActive = false;
        state.signalStrength = 3;
        hide();
        if (audio) audio.updateHorrorProximity(0);
      }
    } else {
      // Calm down gradually
      state.horrorLevel = Math.max(0, state.horrorLevel - dt * 0.55);
      if (state.horrorLevel < 0.05) {
        state.signalStrength = 3;
      }
      if (audio && state.horrorLevel < 0.05) {
        audio.updateHorrorProximity(0);
      }
    }
  }

  return { triggerChase, hide, update };
}
