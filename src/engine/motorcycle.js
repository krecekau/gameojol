import * as THREE from 'three';
import { tryLoadGlbModel } from './assetLoader.js';
import { createSignTexture } from './textures.js';

export function createMotorcycleRig(scene, save) {
  const root = new THREE.Group();
  const bodyTilt = new THREE.Group();
  root.add(bodyTilt);

  // Materials
  const bikeBodyMat = new THREE.MeshPhysicalMaterial({
    color: '#1e293b',
    roughness: 0.22,
    metalness: 0.72,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14
  });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#0b0f17', roughness: 0.55, metalness: 0.4 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#090d14', roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.25, metalness: 0.88 });
  const jacketMat = new THREE.MeshStandardMaterial({ color: save.jacketColor || '#16a34a', roughness: 0.66 });
  const reflectMat = new THREE.MeshBasicMaterial({ color: '#bef264' });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.85 });
  const helmetMat = new THREE.MeshPhysicalMaterial({
    color: '#f1f5f9',
    roughness: 0.12,
    metalness: 0.45,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08
  });
  const visorMat = new THREE.MeshStandardMaterial({ color: '#020617', roughness: 0.05, metalness: 0.95 });
  const boxMat = new THREE.MeshStandardMaterial({ color: save.boxColor || '#22c55e', roughness: 0.42 });
  const boxGlowMat = new THREE.MeshBasicMaterial({ color: '#fef08a' });
  const tailMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });

  // Scooter chassis + sculpted seat + front shield + windshield
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.42, 1.76), bikeBodyMat);
  chassis.position.set(0, 0.5, 0);
  chassis.castShadow = true;
  bodyTilt.add(chassis);

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.88), trimMat);
  seat.position.set(0, 0.78, -0.2);
  bodyTilt.add(seat);

  const frontShield = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.84, 0.4), bikeBodyMat);
  frontShield.position.set(0, 0.86, 0.66);
  frontShield.rotation.x = -0.22;
  frontShield.castShadow = true;
  bodyTilt.add(frontShield);

  const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.06), visorMat);
  windshield.position.set(0, 1.24, 0.62);
  windshield.rotation.x = -0.45;
  bodyTilt.add(windshield);

  // Mudguard & Jakarta 2099 plate
  const mudguard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.4, 0.12), trimMat);
  mudguard.position.set(0, 0.58, -0.95);
  mudguard.rotation.x = 0.32;
  bodyTilt.add(mudguard);

  const plate = new THREE.Mesh(
    new THREE.PlaneGeometry(0.32, 0.14),
    new THREE.MeshBasicMaterial({ map: createSignTexture('B 2099 OJL', '', '#09090b', '#00f0ff') })
  );
  plate.rotation.y = Math.PI;
  plate.position.set(0, 0.6, -1.02);
  bodyTilt.add(plate);

  // Exhaust pipe
  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.068, 0.84, 10), rimMat);
  exhaust.rotation.x = Math.PI / 2 - 0.14;
  exhaust.position.set(0.33, 0.42, -0.52);
  bodyTilt.add(exhaust);

  // Handlebar + mirrors + Handlebar GPS Phone Holder
  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.88, 10), rimMat);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 1.24, 0.56);
  bodyTilt.add(handlebar);

  for (const mx of [-0.41, 0.41]) {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 6), rimMat);
    stem.position.set(mx, 1.35, 0.56);
    bodyTilt.add(stem);
    const mir = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.03), rimMat);
    mir.position.set(mx + Math.sign(mx) * 0.05, 1.46, 0.56);
    bodyTilt.add(mir);
  }

  // Phone Holder mounted on handlebar (always-on GPS glow!)
  const holder = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.04), trimMat);
  holder.position.set(0, 1.29, 0.5);
  holder.rotation.x = -0.6;
  bodyTilt.add(holder);

  const gpsScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.15, 0.095),
    new THREE.MeshBasicMaterial({ color: '#00f0ff' })
  );
  gpsScreen.rotation.x = -0.6;
  gpsScreen.rotation.y = Math.PI;
  gpsScreen.position.set(0, 1.3, 0.478);
  bodyTilt.add(gpsScreen);

  // Wheels
  const makeWheel = (z) => {
    const wg = new THREE.Group();
    wg.position.set(0, 0.32, z);
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.18, 18), wheelMat);
    tire.rotation.z = Math.PI / 2;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.2, 12), rimMat);
    rim.rotation.z = Math.PI / 2;
    wg.add(tire, rim);
    bodyTilt.add(wg);
    return wg;
  };
  const frontWheel = makeWheel(0.78);
  const rearWheel = makeWheel(-0.74);

  // Driver torso, tactical shoulder pads, arms, legs
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.68, 0.34), jacketMat);
  torso.position.set(0, 1.24, -0.06);
  torso.rotation.x = 0.24;
  torso.castShadow = true;
  bodyTilt.add(torso);

  const shoulderPad = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.14, 0.36), trimMat);
  shoulderPad.position.set(0, 1.5, -0.01);
  shoulderPad.rotation.x = 0.24;
  shoulderPad.visible = save.jacketStyle === 'tactical';
  bodyTilt.add(shoulderPad);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.09, 0.36), reflectMat);
  stripe.position.set(0, 1.2, -0.07);
  stripe.rotation.x = 0.24;
  bodyTilt.add(stripe);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.3, 1.38, 0.02);
  const rArmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.6), jacketMat);
  rArmMesh.position.set(0, -0.06, 0.26);
  rightArm.add(rArmMesh);
  bodyTilt.add(rightArm);

  // Diegetic 3D Smartphone held in driver's right hand (raises smoothly when phone opens!)
  const heldPhoneGroup = new THREE.Group();
  const heldBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.42, 0.03), trimMat);
  const heldScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.21, 0.38),
    new THREE.MeshBasicMaterial({ color: '#00f0ff', emissive: '#00f0ff' })
  );
  heldScreen.position.z = -0.016;
  heldScreen.rotation.y = Math.PI;
  heldPhoneGroup.add(heldBody, heldScreen);
  heldPhoneGroup.position.set(0.16, 1.48, 0.42);
  heldPhoneGroup.visible = false;
  bodyTilt.add(heldPhoneGroup);

  // Left arm + legs
  const leftArm = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.6), jacketMat);
  leftArm.position.set(-0.31, 1.28, 0.26);
  leftArm.rotation.y = 0.18;
  leftArm.rotation.x = 0.12;
  bodyTilt.add(leftArm);

  for (const side of [-1, 1]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.44, 0.18), pantsMat);
    leg.position.set(side * 0.24, 0.68, 0.24);
    leg.rotation.x = -0.35;
    bodyTilt.add(leg);
  }

  // Helmet (half / full / cyber)
  const helmetGroup = new THREE.Group();
  helmetGroup.position.set(0, 1.72, 0.07);
  const helmetShell = new THREE.Mesh(new THREE.SphereGeometry(0.24, 18, 16), helmetMat);
  helmetShell.castShadow = true;
  helmetGroup.add(helmetShell);

  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.18), visorMat);
  visor.position.set(0, 0.0, 0.16);
  helmetGroup.add(visor);

  const chinGuard = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.18), helmetMat);
  chinGuard.position.set(0, -0.14, 0.14);
  helmetGroup.add(chinGuard);

  const cyberCrest = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.12, 0.34),
    new THREE.MeshBasicMaterial({ color: '#00f0ff' })
  );
  cyberCrest.position.set(0, 0.24, 0.02);
  helmetGroup.add(cyberCrest);
  bodyTilt.add(helmetGroup);

  // Thermal Delivery Box (standard vs pro neon glowing!)
  const deliveryBox = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.52, 0.48), boxMat);
  deliveryBox.position.set(0, 1.2, -0.7);
  deliveryBox.castShadow = true;
  bodyTilt.add(deliveryBox);

  const boxStrip = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.07, 0.5), boxGlowMat);
  boxStrip.position.set(0, 1.22, -0.7);
  bodyTilt.add(boxStrip);

  // Headlight SpotLight + Volumetric Cone
  const ledLens = new THREE.Mesh(
    new THREE.CircleGeometry(0.14, 12),
    new THREE.MeshBasicMaterial({ color: '#e0f2fe' })
  );
  ledLens.position.set(0, 1.06, 0.87);
  bodyTilt.add(ledLens);

  const headlight = new THREE.SpotLight('#e0f7ff', 62, 72, Math.PI / 4.6, 0.52, 1.15);
  headlight.position.set(0, 1.06, 0.92);
  headlight.castShadow = false;
  const lightTarget = new THREE.Object3D();
  lightTarget.position.set(0, 0.0, 22);
  bodyTilt.add(lightTarget);
  headlight.target = lightTarget;
  bodyTilt.add(headlight);

  const beamGeo = new THREE.ConeGeometry(4.6, 18, 20, 1, true);
  // Pivot di ujung apex (0,0,0) agar saat di-scale untuk lampu jauh TIDAK pernah mundur ke belakang motor!
  beamGeo.translate(0, -9, 0);
  const beamCone = new THREE.Mesh(
    beamGeo,
    new THREE.MeshBasicMaterial({
      color: '#bae6fd',
      transparent: true,
      opacity: 0.085,
      side: THREE.DoubleSide,
      depthWrite: false
    })
  );
  beamCone.rotation.x = -Math.PI / 2 + 0.04;
  beamCone.position.set(0, 1.06, 0.92);
  bodyTilt.add(beamCone);

  const tailMesh = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.12, 0.09), tailMat);
  tailMesh.position.set(0, 0.84, -0.92);
  bodyTilt.add(tailMesh);

  const tailPoint = new THREE.PointLight('#ef4444', 8, 12, 2);
  tailPoint.position.set(0, 0.85, -1.25);
  bodyTilt.add(tailPoint);

  // Optional Blender motor.glb loader (keeps lights & diegetic phone intact)
  tryLoadGlbModel('./models/motor.glb', { scale: 1 }).then((loaded) => {
    if (!loaded) return;
    bodyTilt.children.forEach((child) => {
      if (
        child !== headlight &&
        child !== lightTarget &&
        child !== beamCone &&
        child !== tailPoint &&
        child !== heldPhoneGroup &&
        child !== rightArm
      ) {
        child.visible = false;
      }
    });
    bodyTilt.add(loaded.scene);
  });

  function applyCustomization(nextSave) {
    jacketMat.color.set(nextSave.jacketColor || '#16a34a');
    boxMat.color.set(nextSave.boxColor || '#22c55e');
    shoulderPad.visible = nextSave.jacketStyle === 'tactical';
    chinGuard.visible = nextSave.helmetType === 'full' || nextSave.helmetType === 'cyber';
    cyberCrest.visible = nextSave.helmetType === 'cyber';
    reflectMat.color.set(nextSave.jacketStyle === 'tactical' ? '#00f0ff' : '#bef264');
    boxGlowMat.color.set(nextSave.boxTier === 'pro' ? '#00f0ff' : '#fef08a');
  }
  applyCustomization(save);

  // Panah GPS Hologram 3D mengambang di atas motor (menunjuk tujuan order aktif)
  const gpsArrowGroup = new THREE.Group();
  gpsArrowGroup.position.set(0, 2.75, 0);
  const arrowMat = new THREE.MeshBasicMaterial({ color: '#00f0ff', transparent: true, opacity: 0.9 });
  const arrowShaft = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.55), arrowMat);
  arrowShaft.position.z = 0.12;
  const arrowHead = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.46, 4), arrowMat);
  arrowHead.rotation.x = Math.PI / 2;
  arrowHead.position.z = 0.56;
  gpsArrowGroup.add(arrowShaft, arrowHead);
  gpsArrowGroup.visible = false;
  root.add(gpsArrowGroup);

  // Percikan air ban belakang (water spray di aspal basah & genangan banjir)
  const sprayCount = 28;
  const sprayGeo = new THREE.BufferGeometry();
  const sprayPos = new Float32Array(sprayCount * 3);
  const sprayLife = new Float32Array(sprayCount);
  for (let i = 0; i < sprayCount; i++) {
    sprayPos[i * 3] = (Math.random() - 0.5) * 0.25;
    sprayPos[i * 3 + 1] = 0.15 + Math.random() * 0.25;
    sprayPos[i * 3 + 2] = -0.9 - Math.random() * 0.9;
    sprayLife[i] = Math.random();
  }
  sprayGeo.setAttribute('position', new THREE.BufferAttribute(sprayPos, 3));
  const sprayMat = new THREE.PointsMaterial({ color: '#bae6fd', size: 0.14, transparent: true, opacity: 0 });
  const sprayPoints = new THREE.Points(sprayGeo, sprayMat);
  root.add(sprayPoints);

  scene.add(root);

  function updateVisual(player, state, isBraking, camera, dt, timeSec, navTarget = null, inFlood = false) {
    const highBeam = state.highBeam;
    const horrorLevel = state.horrorLevel;
    const headlightLvl = state.save.upgrades.headlight || 0;
    const fogBeamLvl = state.save.upgrades.fogBeam || 0;

    root.position.set(player.x, player.suspensionBob || 0, player.z);
    root.rotation.y = player.heading;
    bodyTilt.rotation.z = -player.lean;

    const wheelDelta = player.speed * dt * 2.8;
    frontWheel.rotation.x += wheelDelta;
    rearWheel.rotation.x += wheelDelta;

    // Headlight + anti-fog upgrade
    const lvlBonus = 1 + headlightLvl * 0.25 + (highBeam ? fogBeamLvl * 0.22 : 0);
    const flicker = horrorLevel > 0.65 && Math.sin(timeSec * 33) > 0.55 ? 0.22 : 1;
    headlight.intensity = (highBeam ? 105 : 62) * lvlBonus * flicker;
    headlight.distance = (highBeam ? 98 : 66) * lvlBonus;
    headlight.color.set(highBeam && fogBeamLvl > 0 ? '#a5f3fc' : '#e0f7ff');
    beamCone.scale.set(highBeam ? 1.25 : 1, highBeam ? 1.48 : 1, highBeam ? 1.25 : 1);
    beamCone.material.opacity = (highBeam ? 0.11 : 0.07) * flicker;

    tailPoint.intensity = isBraking ? 20 : 7;
    tailMat.color.set(isBraking ? '#ff2a2a' : '#dc2626');

    // Update panah GPS 3D di atas motor
    if (navTarget) {
      gpsArrowGroup.visible = true;
      const dx = navTarget.x - player.x;
      const dz = navTarget.z - player.z;
      const worldAngle = Math.atan2(dx, dz);
      gpsArrowGroup.rotation.y = worldAngle - player.heading;
      gpsArrowGroup.position.y = 2.68 + Math.sin(timeSec * 4.5) * 0.1;
      arrowMat.color.set(navTarget.anomaly ? '#ef4444' : (navTarget.isPickup ? '#f59e0b' : '#00f0ff'));
    } else {
      gpsArrowGroup.visible = false;
    }

    // Update percikan air ban belakang
    const speedAbs = Math.abs(player.speed);
    const sprayPower = speedAbs > 3 ? Math.min(1, (speedAbs - 3) / 16) * (inFlood ? 1.8 : 0.75) : 0;
    sprayMat.opacity = Math.min(0.85, sprayPower * 0.65);
    if (sprayPower > 0.05) {
      const sp = sprayGeo.attributes.position.array;
      for (let i = 0; i < sprayCount; i++) {
        sprayLife[i] -= dt * (1.8 + sprayPower * 1.4);
        if (sprayLife[i] <= 0) {
          sprayLife[i] = 1.0;
          sp[i * 3] = (Math.random() - 0.5) * (inFlood ? 0.65 : 0.28);
          sp[i * 3 + 1] = 0.16;
          sp[i * 3 + 2] = -0.82;
        } else {
          sp[i * 3 + 1] += dt * (inFlood ? 2.1 : 0.75) * sprayLife[i];
          sp[i * 3 + 2] -= dt * (3.2 + speedAbs * 0.12);
        }
      }
      sprayGeo.attributes.position.needsUpdate = true;
    }

    // Animate diegetic hand + phone raise smoothly
    const targetP = state.phoneOpen ? 1 : 0;
    state.phoneAnimProgress += (targetP - state.phoneAnimProgress) * Math.min(1, dt * 7.5);
    const p = state.phoneAnimProgress;

    heldPhoneGroup.visible = p > 0.04;
    if (heldPhoneGroup.visible) {
      heldPhoneGroup.position.set(0.22 - p * 0.14, 1.32 + p * 0.24, 0.36 + p * 0.18);
      heldPhoneGroup.rotation.x = -0.35 + p * 0.25;
      rightArm.rotation.x = -0.45 * p;
      rightArm.rotation.y = -0.32 * p;
    } else {
      rightArm.rotation.x = 0.12;
      rightArm.rotation.y = -0.18;
    }

    // Smooth camera: 3rd-person driving <-> diegetic pan/zoom toward held phone
    const backDist = 6.1 + Math.min(1.5, Math.abs(player.speed) * 0.055);
    const camRideX = player.x - Math.sin(player.heading) * backDist;
    const camRideY = 3.05;
    const camRideZ = player.z - Math.cos(player.heading) * backDist;

    // Close-up phone camera angle over driver's right shoulder
    const camPhoneX = player.x + Math.sin(player.heading + 0.32) * -1.45;
    const camPhoneY = 1.98;
    const camPhoneZ = player.z + Math.cos(player.heading + 0.32) * -1.45;

    const desiredX = THREE.MathUtils.lerp(camRideX, camPhoneX, p);
    const desiredY = THREE.MathUtils.lerp(camRideY, camPhoneY, p);
    const desiredZ = THREE.MathUtils.lerp(camRideZ, camPhoneZ, p);

    camera.position.x = THREE.MathUtils.lerp(camera.position.x, desiredX, Math.min(1, dt * 7.0));
    camera.position.y = THREE.MathUtils.lerp(camera.position.y, desiredY, Math.min(1, dt * 7.0));
    camera.position.z = THREE.MathUtils.lerp(camera.position.z, desiredZ, Math.min(1, dt * 7.0));

    // Smooth FOV zoom
    const targetFov = THREE.MathUtils.lerp(62, 48, p);
    if (Math.abs(camera.fov - targetFov) > 0.05) {
      camera.fov = THREE.MathUtils.lerp(camera.fov, targetFov, Math.min(1, dt * 7));
      camera.updateProjectionMatrix();
    }

    // Subtle shake only while riding
    if (p < 0.3) {
      const shake = (Math.min(0.045, Math.abs(player.speed) * 0.002) + horrorLevel * 0.075) * (1 - p);
      camera.position.x += (Math.random() - 0.5) * shake;
      camera.position.y += (Math.random() - 0.5) * shake;
    }

    const lookRideX = player.x + Math.sin(player.heading) * 5.0;
    const lookRideZ = player.z + Math.cos(player.heading) * 5.0;
    const lookPhoneX = player.x + Math.sin(player.heading) * 0.7;
    const lookPhoneZ = player.z + Math.cos(player.heading) * 0.7;

    camera.lookAt(
      THREE.MathUtils.lerp(lookRideX, lookPhoneX, p),
      THREE.MathUtils.lerp(1.38, 1.54, p),
      THREE.MathUtils.lerp(lookRideZ, lookPhoneZ, p)
    );
    camera.rotation.z += -player.lean * 0.16 * (1 - p);
  }

  return { root, applyCustomization, updateVisual };
}
