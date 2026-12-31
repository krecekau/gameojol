import * as THREE from 'three';
import { buildSmoothRoadCurves } from './roadMath.js';

/**
 * NPC Hidup Jakarta 2099 (semua menempel di trotoar / tepi jalan kurva halus!):
 * - Pejalan kaki (berjalan di trotoar, sebagian menjadi anomali menatap pemain)
 * - Kucing kampung liar (berjalan di pinggir trotoar/gang)
 * - Gerobak pedagang keliling malam (melaju pelan di tepi jalan)
 * - Drone patroli cyber 2099 (melayang di udara di atas jalan)
 *
 * Mekanisme Klakson: tekan H di dekat anomali untuk mengusirnya & dapat bonus +Rp 10.000!
 */
export function createPedestrianSystem(scene) {
  const entities = [];
  const smoothRoads = buildSmoothRoadCurves();
  const palette = ['#38bdf8', '#f43f5e', '#f59e0b', '#a855f7', '#10b981', '#e11d48'];
  const skinMat = new THREE.MeshStandardMaterial({ color: '#c89b7b', roughness: 0.75 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.88 });

  function makeWalker(shirtHex, isAnomaly) {
    const g = new THREE.Group();
    const shirt = new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.7 });
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.24), shirt);
    torso.position.y = 1.12;
    g.add(torso);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 10), skinMat);
    head.position.y = 1.56;
    g.add(head);
    const rim = new THREE.Mesh(
      new THREE.BoxGeometry(0.44, 0.05, 0.25),
      new THREE.MeshBasicMaterial({ color: isAnomaly ? '#f43f5e' : '#38bdf8' })
    );
    rim.position.y = 1.16;
    g.add(rim);
    const legL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.62, 0.14), pantsMat);
    legL.position.set(-0.11, 0.42, 0);
    const legR = legL.clone();
    legR.position.x = 0.11;
    g.add(legL, legR);
    return { group: g, legL, legR };
  }

  function makeCat(colorHex = '#d97706') {
    const g = new THREE.Group();
    const fur = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.85 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.52), fur);
    body.position.y = 0.26;
    g.add(body);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.18, 0.2), fur);
    head.position.set(0, 0.36, 0.3);
    g.add(head);
    const eyeMat = new THREE.MeshBasicMaterial({ color: '#fde047' });
    const eL = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), eyeMat);
    eL.position.set(-0.06, 0.38, 0.4);
    const eR = eL.clone();
    eR.position.x = 0.06;
    g.add(eL, eR);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.05), fur);
    tail.position.set(0, 0.42, -0.26);
    tail.rotation.x = -0.4;
    g.add(tail);
    return { group: g };
  }

  function makeCart() {
    const g = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.82 });
    const base = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 1.8), wood);
    base.position.y = 0.72;
    g.add(base);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.1, 2.0), new THREE.MeshStandardMaterial({ color: '#0e7490' }));
    roof.position.y = 1.95;
    g.add(roof);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), new THREE.MeshBasicMaterial({ color: '#fef08a' }));
    bulb.position.set(0, 1.82, 0.5);
    g.add(bulb);
    const pl = new THREE.PointLight('#fbbf24', 10, 14, 1.6);
    pl.position.set(0, 1.8, 0.5);
    g.add(pl);
    return { group: g };
  }

  function makeDrone() {
    const g = new THREE.Group();
    const body = new THREE.Mesh(
      new THREE.CylinderGeometry(0.55, 0.65, 0.26, 12),
      new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.3, metalness: 0.85 })
    );
    g.add(body);
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), new THREE.MeshBasicMaterial({ color: '#00f0ff' }));
    eye.position.y = -0.14;
    g.add(eye);
    const beam = new THREE.Mesh(
      new THREE.ConeGeometry(2.8, 9.5, 14, 1, true),
      new THREE.MeshBasicMaterial({ color: '#00f0ff', transparent: true, opacity: 0.08, side: THREE.DoubleSide, depthWrite: false })
    );
    beam.position.y = -4.8;
    g.add(beam);
    g.position.y = 9.5;
    return { group: g };
  }

  if (smoothRoads.length > 0) {
    // 14 pejalan kaki di sepanjang trotoar kurva jalan (tidak menembus gedung/tengah jalan)
    for (let i = 0; i < 14; i++) {
      const road = smoothRoads[i % smoothRoads.length];
      const isAnomaly = i % 3 === 0;
      const side = i % 2 === 0 ? 1 : -1;
      const w = makeWalker(palette[i % palette.length], isAnomaly);
      scene.add(w.group);
      entities.push({
        kind: 'walker',
        ...w,
        road,
        t: (i * 0.13 + 0.08) % 0.88 + 0.06,
        dir: i % 2 === 0 ? 1 : -1,
        sideOffset: (road.width / 2 + road.sidewalk * 0.55) * side,
        speed: 2.1 + (i % 4) * 0.45,
        isAnomaly,
        vanished: 0
      });
    }

    // 6 kucing kampung berjalan di tepi trotoar
    const catColors = ['#f59e0b', '#cbd5e1', '#1f2937', '#92400e', '#ea580c'];
    for (let i = 0; i < 6; i++) {
      const road = smoothRoads[(i + 2) % smoothRoads.length];
      const side = i % 2 === 0 ? -1 : 1;
      const c = makeCat(catColors[i % catColors.length]);
      scene.add(c.group);
      entities.push({
        kind: 'cat',
        ...c,
        road,
        t: (i * 0.19 + 0.12) % 0.8 + 0.1,
        dir: i % 2 === 0 ? 1 : -1,
        sideOffset: (road.width / 2 + road.sidewalk * 0.38) * side,
        speed: 2.6,
        vanished: 0
      });
    }

    // 3 gerobak makanan keliling di pinggir jalan
    for (let i = 0; i < 3; i++) {
      const road = smoothRoads[i % smoothRoads.length];
      const ct = makeCart();
      scene.add(ct.group);
      entities.push({
        kind: 'cart',
        ...ct,
        road,
        t: (i * 0.27 + 0.15) % 0.8 + 0.1,
        dir: i % 2 === 0 ? 1 : -1,
        sideOffset: (road.width / 2 - 0.85) * (i % 2 === 0 ? 1 : -1),
        speed: 1.5,
        vanished: 0
      });
    }
  }

  // 4 drone patroli cyber melayang di udara (bebas dari gedung di ketinggian 9.5 m)
  for (const [cx, cz] of [[0, -20], [160, -80], [-140, 120], [0, -320]]) {
    const d = makeDrone();
    d.group.position.set(cx, 9.5, cz);
    scene.add(d.group);
    entities.push({ kind: 'drone', ...d, cx, cz, rad: 38, angle: Math.random() * 6, speed: 0.25, vanished: 0 });
  }

  function tryHonkBanish(player) {
    let banishedCount = 0;
    for (const e of entities) {
      if (e.kind !== 'walker' || !e.isAnomaly || e.vanished > 0) continue;
      const d = Math.hypot(player.x - e.group.position.x, player.z - e.group.position.z);
      if (d < 22) {
        e.vanished = 22;
        e.group.visible = false;
        banishedCount++;
      }
    }
    return banishedCount;
  }

  function update(dt, timeSec, state) {
    const player = state.player;
    for (const e of entities) {
      if (e.vanished > 0) {
        e.vanished -= dt;
        e.group.visible = false;
        continue;
      }
      e.group.visible = true;

      if (e.kind === 'drone') {
        e.angle += e.speed * dt;
        e.group.position.x = e.cx + Math.cos(e.angle) * e.rad;
        e.group.position.z = e.cz + Math.sin(e.angle) * e.rad;
        e.group.position.y = 9.5 + Math.sin(timeSec * 2 + e.angle) * 0.7;
        e.group.rotation.y = -e.angle;
        continue;
      }

      if (e.kind === 'walker' && e.isAnomaly) {
        const d = Math.hypot(player.x - e.group.position.x, player.z - e.group.position.z);
        if (d < 20) {
          e.group.rotation.y = Math.atan2(player.x - e.group.position.x, player.z - e.group.position.z);
          e.legL.rotation.x = 0;
          e.legR.rotation.x = 0;
          state.radarWarning = Math.max(state.radarWarning, 0.72);
          continue;
        }
      }

      // Gerak mulus bolak-balik di trotoar kurva ROAD_PATHS
      const dtCurve = (e.speed * dt) / Math.max(10, e.road.length);
      e.t += dtCurve * e.dir;
      if (e.t > 0.96) {
        e.t = 0.96;
        e.dir = -1;
      } else if (e.t < 0.04) {
        e.t = 0.04;
        e.dir = 1;
      }

      const pt = e.road.curve.getPointAt(e.t);
      const tan = e.road.curve.getTangentAt(e.t);
      const nx = -tan.z;
      const nz = tan.x;
      const nLen = Math.hypot(nx, nz) || 1;
      e.group.position.set(
        pt.x + (nx / nLen) * e.sideOffset,
        0.04,
        pt.z + (nz / nLen) * e.sideOffset
      );
      e.group.rotation.y = Math.atan2(tan.x * e.dir, tan.z * e.dir);

      if (e.kind === 'walker') {
        const sw = Math.sin(timeSec * 5.2 + e.t * 40) * 0.45;
        e.legL.rotation.x = sw;
        e.legR.rotation.x = -sw;
      }
    }
  }

  return { update, tryHonkBanish };
}
