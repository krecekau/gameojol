import * as THREE from 'three';
import {
  FUEL_KIOSKS,
  LANDMARKS,
  ROAD_PORTALS,
  ROUNDABOUTS,
  WORLD_DEPTH,
  WORLD_WIDTH
} from '../core/config.js';
import {
  buildRibbonGeometry,
  buildSmoothRoadCurves,
  hasRoadClearance,
  isUsingCustomGeojson
} from './roadMath.js';
import {
  createDampWallTexture,
  createGlowTexture,
  createGroundTexture,
  createMistTexture,
  createSidewalkTexture,
  createSignTexture,
  createWetAsphaltTextures
} from './textures.js';

function createSkyscraperWindowTexture(accentHex = '#00f0ff') {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#070b14';
  ctx.fillRect(0, 0, 128, 256);
  for (let y = 10; y < 246; y += 14) {
    for (let x = 8; x < 120; x += 14) {
      if (Math.random() > 0.6) {
        ctx.fillStyle = Math.random() > 0.72 ? accentHex : (Math.random() > 0.4 ? '#fde68a' : '#38bdf8');
        ctx.fillRect(x, y, 8, 7);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildWorld(scene, rainCount = 420) {
  const colliders = [];
  const streetLights = [];
  const mistSprites = [];
  const smoothRoads = buildSmoothRoadCurves();

  // Daftar area yang sudah terisi (circle footprint) untuk MENCEGAH OVERLAP antar gedung, landmark, & pohon
  const occupiedFootprints = [];
  const registerFootprint = (x, z, r) => occupiedFootprints.push({ x, z, r });
  const isFreeOfFootprints = (x, z, r, padding = 2.5) => {
    for (let i = 0; i < occupiedFootprints.length; i++) {
      const f = occupiedFootprints[i];
      if (Math.hypot(x - f.x, z - f.z) < f.r + r + padding) return false;
    }
    return true;
  };

  const glowAmber = createGlowTexture('rgba(255, 210, 120, 0.95)');
  const glowCyan = createGlowTexture('rgba(0, 240, 255, 0.92)');
  const glowRed = createGlowTexture('rgba(255, 60, 80, 0.95)');
  const mistTex = createMistTexture();

  const addCollider = (x, z, w, d) => {
    colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 });
  };

  // Pre-reserve seluruh landmark, SPBU, Pertamini, TPU, & titik spawn pemain agar tidak tertimpa gedung
  registerFootprint(0, 8, 14);
  registerFootprint(LANDMARKS.spbu.x, LANDMARKS.spbu.z, 13);
  for (const r of LANDMARKS.restos) registerFootprint(r.x, r.z, 10);
  for (const d of [...LANDMARKS.safeDropoffs, ...LANDMARKS.hauntedDropoffs]) registerFootprint(d.x, d.z, 12);
  for (const k of FUEL_KIOSKS) registerFootprint(k.x, k.z, 7);
  for (const pt of ROAD_PORTALS) registerFootprint(pt.x, pt.z, 8);
  registerFootprint(-365, 408, 22); // Area TPU Karang Suwung

  // Base terrain
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD_WIDTH + 600, WORLD_DEPTH + 600),
    new THREE.MeshStandardMaterial({ map: createGroundTexture(), roughness: 0.95, metalness: 0.05 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Northern coastal water strip
  const water = new THREE.Mesh(
    new THREE.PlaneGeometry(WORLD_WIDTH + 600, 320),
    new THREE.MeshStandardMaterial({ color: '#061a2e', roughness: 0.12, metalness: 0.86 })
  );
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, -0.02, -820);
  scene.add(water);

  // Wet asphalt PBR road material
  const asphalt = createWetAsphaltTextures();
  const roadMat = new THREE.MeshStandardMaterial({
    map: asphalt.map,
    roughnessMap: asphalt.roughnessMap,
    bumpMap: asphalt.bumpMap,
    bumpScale: 0.05,
    roughness: 0.44,
    metalness: 0.36,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
    side: THREE.DoubleSide
  });
  const sidewalkMat = new THREE.MeshStandardMaterial({ map: createSidewalkTexture(), roughness: 0.78, side: THREE.DoubleSide });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.45, metalness: 0.7 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#452c1e', roughness: 0.88 });

  // Render kurva jalan HALUS (CatmullRomCurve3 ribbon — nol sambungan patah & nol Z-fighting!)
  const centerLineMat = new THREE.MeshBasicMaterial({
    color: '#e2e8f0',
    transparent: true,
    opacity: 0.34,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    side: THREE.DoubleSide
  });

  smoothRoads.forEach((road, idx) => {
    const divisions = Math.max(18, Math.min(110, Math.round(road.length / 10)));
    // Slight per-road Y micro-offset avoids Z-fighting at intersections
    const yOffset = (idx % 5) * 0.004;

    const curbGeo = buildRibbonGeometry(road.curve, road.width + road.sidewalk * 2, divisions, 0.012 + yOffset, 10);
    const curb = new THREE.Mesh(curbGeo, sidewalkMat);
    curb.receiveShadow = true;
    scene.add(curb);

    const asphGeo = buildRibbonGeometry(road.curve, road.width, divisions, 0.042 + yOffset, 12);
    const asph = new THREE.Mesh(asphGeo, roadMat);
    asph.receiveShadow = true;
    scene.add(asph);

    if (road.kind === 'main' || road.kind === 'ring') {
      const lineGeo = buildRibbonGeometry(road.curve, 0.28, divisions, 0.062 + yOffset, 8);
      const line = new THREE.Mesh(lineGeo, centerLineMat);
      scene.add(line);
    }
  });

  // Central Roundabout (Bundaran HI Cyber-2099 — dilewati jika memakai peta asli jakarta.geojson)
  for (const rb of (isUsingCustomGeojson() ? [] : ROUNDABOUTS)) {
    const pad = new THREE.Mesh(new THREE.CircleGeometry(rb.radius, 48), roadMat);
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(rb.x, 0.056, rb.z);
    scene.add(pad);

    const island = new THREE.Mesh(new THREE.CylinderGeometry(8.2, 8.6, 0.65, 28), sidewalkMat);
    island.position.set(rb.x, 0.32, rb.z);
    scene.add(island);

    const monument = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 1.4, 10.5, 8),
      new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.3, metalness: 0.8 })
    );
    monument.position.set(rb.x, 5.2, rb.z);
    scene.add(monument);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(2.8, 0.18, 8, 32),
      new THREE.MeshBasicMaterial({ color: '#00f0ff' })
    );
    ring.position.set(rb.x, 10.5, rb.z);
    ring.rotation.x = Math.PI / 2;
    scene.add(ring);
    addCollider(rb.x, rb.z, 15, 15);
  }

  // Elevated Abandoned Monorail
  const wallA = createDampWallTexture('#475569', '#16202e');
  const concreteMat = new THREE.MeshStandardMaterial({ map: wallA.map, roughness: 0.9 });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(360, 1.8, 7.2), concreteMat);
  deck.position.set(0, 12.2, -195);
  deck.rotation.y = 0.08;
  scene.add(deck);
  const railNeon = new THREE.Mesh(new THREE.BoxGeometry(360, 0.24, 0.24), new THREE.MeshBasicMaterial({ color: '#00f0ff' }));
  railNeon.position.set(0, 11.4, -191.4);
  railNeon.rotation.y = 0.08;
  scene.add(railNeon);

  // Pilar penopang beton monorel agar struktur realistis menapak tanah
  for (let p = -150; p <= 150; p += 38) {
    const px = Math.cos(0.08) * p;
    const pz = -195 - Math.sin(0.08) * p;
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(3.4, 11.8, 3.4), concreteMat);
    pillar.position.set(px, 5.9, pz);
    scene.add(pillar);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(6.4, 1.0, 4.4), concreteMat);
    cap.position.set(px, 11.2, pz);
    cap.rotation.y = 0.08;
    scene.add(cap);
    registerFootprint(px, pz, 3.5);
    addCollider(px, pz, 3.4, 3.4);
  }

  // Baliho neon cyberpunk di jalan protokol
  const billboards = [];
  const bbSpecs = [
    [-26, 72, 0.12, 'KOPI 2099', 'BUKA 24 JAM', '#0c4a6e', '#00f0ff'],
    [28, -66, -0.3, 'OJOL CYBER', 'SHIFT MALAM', '#3b0764', '#f472b6'],
    [-190, 26, 0.15, 'RAMEN NEO', 'PEDAS LV.99', '#7f1d1d', '#fde047']
  ];
  for (const [bx, bz, brot, t1, t2, bgHex, fgHex] of bbSpecs) {
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    bg.rotation.y = brot;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 9.5, 8), darkMetalMat);
    pole.position.y = 4.75;
    bg.add(pole);
    const boardMat = new THREE.MeshBasicMaterial({ map: createSignTexture(t1, t2, bgHex, fgHex) });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 2.8), boardMat);
    board.position.set(0, 9.2, 0.12);
    bg.add(board);
    scene.add(bg);
    billboards.push({ mat: boardMat, phase: Math.random() * 6 });
  }

  // InstancedMesh: 3 variasi arsitektur Jakarta 2099 (Menara Kaca, Ruko Neon, Rumah/Kontrakan) TANPA overlap!
  const towerInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ map: createSkyscraperWindowTexture('#00f0ff'), roughness: 0.42, metalness: 0.65 }),
    100
  );
  const rukoInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ map: createSkyscraperWindowTexture('#f472b6'), roughness: 0.68, metalness: 0.32 }),
    90
  );
  const houseInst = new THREE.InstancedMesh(
    new THREE.BoxGeometry(1, 1, 1),
    new THREE.MeshStandardMaterial({ map: createSkyscraperWindowTexture('#fbbf24'), roughness: 0.85, metalness: 0.12 }),
    80
  );
  const dummy = new THREE.Object3D();
  let cTower = 0, cRuko = 0, cHouse = 0;
  for (let i = 0; i < 4200 && (cTower < 100 || cRuko < 90 || cHouse < 80); i++) {
    const rx = (Math.random() - 0.5) * (WORLD_WIDTH - 110);
    const rz = (Math.random() - 0.5) * (WORLD_DEPTH - 290) + 40;
    if (rz < -650) continue;
    const distCenter = Math.hypot(rx, rz);

    let kind = 'house';
    if (distCenter < 290 && cTower < 100) kind = Math.random() < 0.72 ? 'tower' : 'ruko';
    else if (distCenter < 480 && cRuko < 90) kind = Math.random() < 0.6 ? 'ruko' : 'house';
    else if (cHouse >= 80 && cRuko < 90) kind = 'ruko';
    else if (cHouse >= 80 && cTower < 100) kind = 'tower';

    const bw = kind === 'tower' ? 14 + Math.random() * 14 : (kind === 'ruko' ? 10 + Math.random() * 9 : 8 + Math.random() * 7);
    const bd = kind === 'tower' ? 14 + Math.random() * 14 : (kind === 'ruko' ? 9 + Math.random() * 8 : 8 + Math.random() * 7);
    const footR = Math.hypot(bw, bd) * 0.52;
    if (!hasRoadClearance(smoothRoads, rx, rz, footR, 3.5)) continue;
    if (!isFreeOfFootprints(rx, rz, footR, 3.2)) continue;

    const bh = kind === 'tower' ? 22 + Math.random() * 38 : (kind === 'ruko' ? 7.5 + Math.random() * 6.5 : 4.2 + Math.random() * 3.0);
    dummy.position.set(rx, bh / 2, rz);
    dummy.scale.set(bw, bh, bd);
    dummy.rotation.set(0, (Math.random() - 0.5) * 0.35, 0);
    dummy.updateMatrix();

    if (kind === 'tower' && cTower < 100) towerInst.setMatrixAt(cTower++, dummy.matrix);
    else if (kind === 'ruko' && cRuko < 90) rukoInst.setMatrixAt(cRuko++, dummy.matrix);
    else if (cHouse < 80) houseInst.setMatrixAt(cHouse++, dummy.matrix);
    else continue;

    registerFootprint(rx, rz, footR);
    addCollider(rx, rz, bw * 0.92, bd * 0.92);
  }
  towerInst.count = cTower; rukoInst.count = cRuko; houseInst.count = cHouse;
  towerInst.instanceMatrix.needsUpdate = true;
  rukoInst.instanceMatrix.needsUpdate = true;
  houseInst.instanceMatrix.needsUpdate = true;
  scene.add(towerInst, rukoInst, houseInst);

  // Zona genangan banjir reflektif di area rendah (Rawa Timur, Pesisir Utara, Kampung Pulo)
  const floodZones = [
    { x: 360, z: 295, radius: 22 },
    { x: -120, z: -690, radius: 26 },
    { x: 45, z: 260, radius: 18 }
  ];
  const floodMat = new THREE.MeshStandardMaterial({
    color: '#082f49',
    roughness: 0.06,
    metalness: 0.92,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide
  });
  for (const fz of floodZones) {
    const p = new THREE.Mesh(new THREE.CircleGeometry(fz.radius, 32), floodMat);
    p.rotation.x = -Math.PI / 2;
    p.position.set(fz.x, 0.078, fz.z);
    scene.add(p);
  }

  // InstancedMesh: Pohon malam TANPA overlap gedung, warung, jalan, maupun sesama pohon!
  const maxTrees = 240;
  const tCrown = new THREE.InstancedMesh(
    new THREE.DodecahedronGeometry(3.2, 1),
    new THREE.MeshStandardMaterial({ color: '#103425', roughness: 0.88 }),
    maxTrees
  );
  const tTrunk = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.4, 0.7, 6.2, 6),
    new THREE.MeshStandardMaterial({ color: '#2b1e16', roughness: 0.95 }),
    maxTrees
  );
  let tPlaced = 0;
  for (let i = 0; i < 2800 && tPlaced < maxTrees; i++) {
    const rx = (Math.random() - 0.5) * (WORLD_WIDTH - 90);
    const rz = (Math.random() - 0.5) * (WORLD_DEPTH - 260) + 30;
    const sc = 0.85 + Math.random() * 0.85;
    const trR = 3.2 * sc;
    if (rz < -650) continue;
    if (!hasRoadClearance(smoothRoads, rx, rz, trR, 2.6)) continue;
    if (!isFreeOfFootprints(rx, rz, trR, 1.8)) continue;

    dummy.position.set(rx, 3.1 * sc, rz);
    dummy.scale.setScalar(sc);
    dummy.rotation.set(0, 0, 0);
    dummy.updateMatrix();
    tTrunk.setMatrixAt(tPlaced, dummy.matrix);
    dummy.position.set(rx, 6.8 * sc, rz);
    dummy.updateMatrix();
    tCrown.setMatrixAt(tPlaced, dummy.matrix);

    registerFootprint(rx, rz, trR);
    addCollider(rx, rz, 1.2 * sc, 1.2 * sc);
    tPlaced++;
  }
  tTrunk.count = tPlaced;
  tCrown.count = tPlaced;
  tTrunk.instanceMatrix.needsUpdate = true;
  tCrown.instanceMatrix.needsUpdate = true;
  scene.add(tTrunk, tCrown);

  // Warungs (landmarks)
  for (const r of LANDMARKS.restos) {
    const g = new THREE.Group();
    g.position.set(r.x, 0, r.z);
    const stall = new THREE.Mesh(
      new THREE.BoxGeometry(7.6, 3.2, 4.8),
      new THREE.MeshStandardMaterial({ map: wallA.map, roughness: 0.84 })
    );
    stall.position.y = 1.6;
    g.add(stall);
    const awning = new THREE.Mesh(
      new THREE.BoxGeometry(8.4, 0.12, 3.2),
      new THREE.MeshStandardMaterial({ color: '#0f766e', roughness: 0.6 })
    );
    awning.position.set(0, 2.85, 3.2);
    awning.rotation.x = 0.22;
    g.add(awning);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(7.5, 1.55),
      new THREE.MeshBasicMaterial({ map: createSignTexture(r.name.split(' ').slice(0, 2).join(' '), 'BUKA 24 JAM', '#064e3b', '#00f0ff') })
    );
    sign.position.set(0, 3.4, 2.5);
    g.add(sign);
    const table = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.82, 0.9), woodMat);
    table.position.set(-1.1, 0.41, 3.4);
    g.add(table);
    const pl = new THREE.PointLight('#fbbf24', 24, 24, 1.5);
    pl.position.set(0, 2.6, 4.2);
    g.add(pl);
    scene.add(g);
    addCollider(r.x, r.z, 7.6, 5.2);
  }

  // SPBU Utama
  {
    const s = LANDMARKS.spbu;
    const g = new THREE.Group();
    g.position.set(s.x, 0, s.z);
    const canopy = new THREE.Mesh(
      new THREE.BoxGeometry(12, 0.95, 8.2),
      new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.35 })
    );
    canopy.position.y = 5.4;
    g.add(canopy);
    const fascia = new THREE.Mesh(
      new THREE.PlaneGeometry(11.4, 1.15),
      new THREE.MeshBasicMaterial({ map: createSignTexture('SPBU CYBER', 'BENSIN GRATIS', '#dc2626', '#ffffff') })
    );
    fascia.position.set(0, 5.45, 4.15);
    g.add(fascia);
    const light = new THREE.PointLight('#bae6fd', 28, 28, 1.4);
    light.position.set(0, 4.7, 0);
    g.add(light);
    scene.add(g);
    addCollider(s.x, s.z, 2.0, 1.6);
  }

  // Portal Jalan Kampung Malam (Merah-Putih + Collider ikut rotasi dengan bounding box akurat!)
  const portalRed = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.4 });
  const portalWhite = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 });
  for (const pt of ROAD_PORTALS) {
    const pg = new THREE.Group();
    pg.position.set(pt.x, 0, pt.z);
    pg.rotation.y = pt.rotY;
    const pL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 1.5, 0.4), darkMetalMat);
    pL.position.set(-4.2, 0.75, 0);
    const pR = pL.clone();
    pR.position.x = 4.2;
    pg.add(pL, pR);
    for (let s = -3.4; s <= 3.4; s += 1.15) {
      const seg = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.24, 0.22), Math.round(s) % 2 === 0 ? portalRed : portalWhite);
      seg.position.set(s, 1.15, 0);
      pg.add(seg);
    }
    const warn = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 0.7),
      new THREE.MeshBasicMaterial({ map: createSignTexture('PORTAL', 'TUTUP MALAM', '#991b1b', '#fef08a') })
    );
    warn.position.set(0, 1.72, 0.14);
    pg.add(warn);
    scene.add(pg);
    // Hitung ukuran AABB hasil rotasi agar collider selaras dengan palang portal
    const cosR = Math.abs(Math.cos(pt.rotY));
    const sinR = Math.abs(Math.sin(pt.rotY));
    const barW = 8.4;
    const barD = 0.9;
    addCollider(pt.x, pt.z, barW * cosR + barD * sinR, barW * sinR + barD * cosR);
  }

  // Pom Bensin Eceran / Pertamini Darurat
  for (const k of FUEL_KIOSKS) {
    const kg = new THREE.Group();
    kg.position.set(k.x, 0, k.z);
    const kiosk = new THREE.Mesh(
      new THREE.BoxGeometry(2.2, 2.3, 1.5),
      new THREE.MeshStandardMaterial({ color: '#0284c7', roughness: 0.35 })
    );
    kiosk.position.y = 1.15;
    kg.add(kiosk);
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 0.75),
      new THREE.MeshBasicMaterial({ map: createSignTexture('PERTAMINI', 'Rp 20.000', '#0369a1', '#fde047') })
    );
    sign.position.set(0, 2.6, 0.78);
    kg.add(sign);
    const kl = new THREE.PointLight('#38bdf8', 14, 18, 1.5);
    kl.position.set(0, 2.6, 1.5);
    kg.add(kl);
    scene.add(kg);
    addCollider(k.x, k.z, 2.2, 1.5);
  }

  // TPU Karang Suwung + Mist
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#525f70', roughness: 0.94 });
  for (let i = 0; i < 28; i++) {
    const gx = -376 + (i % 7) * 3.8;
    const gz = 398 + Math.floor(i / 7) * 4.2;
    const nisan = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.98, 0.2), stoneMat);
    nisan.position.set(gx, 0.5, gz);
    scene.add(nisan);
  }
  for (const [mx, mz] of [[-365, 405], [375, 410], [425, -420], [225, 640]]) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: mistTex, transparent: true, opacity: 0.48, depthWrite: false }));
    m.position.set(mx, 2.2, mz);
    m.scale.set(24, 8, 1);
    scene.add(m);
    mistSprites.push({ sprite: m, baseX: mx, phase: Math.random() * 6 });
  }

  // Neon street lamps near main junctions
  const lampSpots = [
    [-20, 20, 'cyan'], [16, -24, 'amber'], [-10, 120, 'amber'], [26, 120, 'cyan'],
    [-28, -140, 'cyan'], [14, -140, 'amber'], [-160, 20, 'amber'], [180, -36, 'cyan'],
    [-365, 385, 'red'], [365, 390, 'red'], [405, -405, 'red'], [215, 620, 'red']
  ];
  for (const [lx, lz, tone] of lampSpots) {
    const g = new THREE.Group();
    g.position.set(lx, 0, lz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 6.8, 7), darkMetalMat);
    pole.position.y = 3.4;
    g.add(pole);
    const color = tone === 'red' ? '#ef4444' : (tone === 'cyan' ? '#00f0ff' : '#ffd591');
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 8), new THREE.MeshBasicMaterial({ color }));
    bulb.position.y = 6.8;
    g.add(bulb);
    const sprite = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: tone === 'red' ? glowRed : (tone === 'cyan' ? glowCyan : glowAmber), transparent: true, depthWrite: false, opacity: 0.8 })
    );
    sprite.position.y = 6.8;
    sprite.scale.set(4.2, 4.2, 1);
    g.add(sprite);
    const point = new THREE.PointLight(color, tone === 'red' ? 14 : 20, 26, 1.5);
    point.position.y = 6.4;
    g.add(point);
    scene.add(g);
    streetLights.push({ light: point, sprite, baseIntensity: tone === 'red' ? 14 : 20, creepy: tone === 'red', phase: Math.random() * 6 });
  }

  // Target Beacon
  const beaconGroup = new THREE.Group();
  const beaconRing = new THREE.Mesh(
    new THREE.RingGeometry(2.4, 3.1, 32),
    new THREE.MeshBasicMaterial({ color: '#00f0ff', side: THREE.DoubleSide, transparent: true, opacity: 0.92 })
  );
  beaconRing.rotation.x = -Math.PI / 2;
  beaconRing.position.y = 0.08;
  beaconGroup.add(beaconRing);
  const beaconPillar = new THREE.Mesh(
    new THREE.CylinderGeometry(1.3, 1.3, 24, 18, 1, true),
    new THREE.MeshBasicMaterial({ color: '#00f0ff', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
  );
  beaconPillar.position.y = 12;
  beaconGroup.add(beaconPillar);
  beaconGroup.visible = false;
  scene.add(beaconGroup);

  // Kabel listrik menjuntai antar-tiang lampu utama (khas gang Jakarta)
  const cableMat = new THREE.LineBasicMaterial({ color: '#0f172a', transparent: true, opacity: 0.75 });
  for (let i = 0; i < lampSpots.length - 1; i++) {
    const [x1, z1] = lampSpots[i];
    const [x2, z2] = lampSpots[i + 1];
    if (Math.hypot(x2 - x1, z2 - z1) > 95) continue;
    const curve = new THREE.QuadraticBezierCurve3(
      new THREE.Vector3(x1, 6.45, z1),
      new THREE.Vector3((x1 + x2) / 2, 4.9, (z1 + z2) / 2),
      new THREE.Vector3(x2, 6.45, z2)
    );
    const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(12));
    scene.add(new THREE.Line(geo, cableMat));
  }

  // Rain
  const rainGeo = new THREE.BufferGeometry();
  const rainPositions = new Float32Array(rainCount * 3);
  for (let i = 0; i < rainCount; i++) {
    rainPositions[i * 3] = (Math.random() - 0.5) * 54;
    rainPositions[i * 3 + 1] = Math.random() * 20;
    rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 54;
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPositions, 3));
  const rainPoints = new THREE.Points(rainGeo, new THREE.PointsMaterial({ color: '#a5f3fc', size: 0.11, transparent: true, opacity: 0.45 }));
  scene.add(rainPoints);

  function updateWorld(timeSec, dt, playerX, playerZ, horrorLevel, rainIntensity = 1.0) {
    for (const s of streetLights) {
      if (s.creepy || horrorLevel > 0.35) {
        const on = Math.sin(timeSec * 14 + s.phase) * Math.sin(timeSec * 31 + s.phase) > -0.35 ? 1 : 0.12;
        s.light.intensity = s.baseIntensity * on;
        s.sprite.material.opacity = 0.8 * on;
      }
    }
    for (const m of mistSprites) m.sprite.position.x = m.baseX + Math.sin(timeSec * 0.22 + m.phase) * 4.2;
    rainPoints.position.set(playerX, 0, playerZ);
    const pos = rainGeo.attributes.position.array;
    for (let i = 0; i < rainCount; i++) {
      const idx = i * 3 + 1;
      pos[idx] -= (12 + rainIntensity * 12 + horrorLevel * 5) * dt;
      if (pos[idx] < 0) pos[idx] = 20;
    }
    rainGeo.attributes.position.needsUpdate = true;
    rainPoints.material.opacity = 0.14 + rainIntensity * 0.42;
    for (const bb of billboards) {
      bb.mat.opacity = Math.sin(timeSec * 9 + bb.phase) > -0.78 ? 1.0 : 0.4;
    }
    if (beaconGroup.visible) {
      const sc = 1 + Math.sin(timeSec * 4) * 0.14;
      beaconRing.scale.set(sc, sc, 1);
    }
  }

  function setBeacon(x, z, colorHex = '#00f0ff', visible = true) {
    beaconGroup.visible = visible;
    if (visible) {
      beaconGroup.position.set(x, 0, z);
      beaconRing.material.color.set(colorHex);
      beaconPillar.material.color.set(colorHex);
    }
  }

  return { colliders, floodZones, updateWorld, setBeacon };
}
