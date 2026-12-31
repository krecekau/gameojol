import * as THREE from 'three';
import { buildSmoothRoadCurves } from './roadMath.js';

/**
 * Sistem lalu lintas malam NPC (mobil & motor) yang mengikuti kurva jalan halus (CatmullRomCurve3)
 * dari ROAD_PATHS sehingga TIDAK lagi menabrak trotoar atau gedung!
 */
export function createTrafficSystem(scene) {
  const vehicles = [];
  const smoothRoads = buildSmoothRoadCurves().filter((r) => r.kind === 'main' || r.kind === 'ring');

  const bodyColors = ['#475569', '#1e3a8a', '#7f1d1d', '#3f3f46', '#065f46', '#78350f'];
  const tireMat = new THREE.MeshStandardMaterial({ color: '#090d14', roughness: 0.85 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.1, metalness: 0.9 });
  const headMat = new THREE.MeshBasicMaterial({ color: '#fef9c3' });
  const tailMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });

  function buildCar(colorHex) {
    const g = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.3, metalness: 0.6 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.72, 4.1), paint);
    base.position.y = 0.62;
    base.castShadow = true;
    g.add(base);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.62, 2.2), paint);
    cabin.position.set(0, 1.24, -0.2);
    cabin.castShadow = true;
    g.add(cabin);

    const win = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.44, 1.85), glassMat);
    win.position.set(0, 1.22, -0.2);
    g.add(win);

    const wGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12);
    for (const [wx, wz] of [[-0.92, 1.25], [0.92, 1.25], [-0.92, -1.25], [0.92, -1.25]]) {
      const w = new THREE.Mesh(wGeo, tireMat);
      w.rotation.z = Math.PI / 2;
      w.position.set(wx, 0.32, wz);
      g.add(w);
    }

    for (const lx of [-0.62, 0.62]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.16, 0.08), headMat);
      hl.position.set(lx, 0.66, 2.08);
      g.add(hl);

      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.08), tailMat);
      tl.position.set(lx, 0.68, -2.08);
      g.add(tl);
    }

    const beam = new THREE.SpotLight('#fef3c7', 22, 26, Math.PI / 5.5, 0.6, 1.5);
    beam.position.set(0, 0.72, 2.1);
    const tgt = new THREE.Object3D();
    tgt.position.set(0, 0, 14);
    g.add(tgt);
    beam.target = tgt;
    g.add(beam);

    return g;
  }

  function buildNpcMotor(colorHex) {
    const g = new THREE.Group();
    const paint = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.35, metalness: 0.5 });

    const body = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 1.7), paint);
    body.position.y = 0.6;
    g.add(body);

    const rider = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.72, 0.32), new THREE.MeshStandardMaterial({ color: '#1e293b' }));
    rider.position.set(0, 1.25, -0.05);
    g.add(rider);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.2 }));
    head.position.set(0, 1.72, 0);
    g.add(head);

    const hl = new THREE.Mesh(new THREE.CircleGeometry(0.14, 8), headMat);
    hl.position.set(0, 0.85, 0.88);
    g.add(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.1, 0.08), tailMat);
    tl.position.set(0, 0.78, -0.88);
    g.add(tl);

    return g;
  }

  // Spawn 8 kendaraan patroli mengikuti kurva ROAD_PATHS utama & ring road
  if (smoothRoads.length > 0) {
    for (let i = 0; i < 8; i++) {
      const road = smoothRoads[i % smoothRoads.length];
      const dir = i % 2 === 0 ? 1 : -1;
      const type = i % 3 === 0 ? 'motor' : 'car';
      const color = bodyColors[i % bodyColors.length];
      const mesh = type === 'car' ? buildCar(color) : buildNpcMotor(color);
      scene.add(mesh);

      vehicles.push({
        road,
        t: (i * 0.17) % 1,
        dir,
        speed: (type === 'motor' ? 12.5 : 9.5) + (i % 3) * 1.4,
        laneOffset: (road.width * 0.24) * dir, // Lajur sesuai arah
        mesh,
        radius: type === 'car' ? 2.1 : 1.0
      });
    }
  }

  function update(dt, player) {
    for (let i = 0; i < vehicles.length; i++) {
      const v = vehicles[i];
      const dtCurve = (v.speed * dt) / Math.max(10, v.road.length);
      v.t += dtCurve * v.dir;
      if (v.t > 0.995) {
        v.t = 0.005;
      } else if (v.t < 0.005) {
        v.t = 0.995;
      }

      const pt = v.road.curve.getPointAt(v.t);
      const tan = v.road.curve.getTangentAt(v.t);
      // Normal samping untuk posisi lajur
      const nx = -tan.z;
      const nz = tan.x;
      const nLen = Math.hypot(nx, nz) || 1;

      const wx = pt.x + (nx / nLen) * v.laneOffset;
      const wz = pt.z + (nz / nLen) * v.laneOffset;
      v.mesh.position.set(wx, 0.04, wz);
      v.mesh.rotation.y = Math.atan2(tan.x * v.dir, tan.z * v.dir);

      // Player bump check
      const dx = player.x - wx;
      const dz = player.z - wz;
      const dist = Math.hypot(dx, dz);
      const minDist = v.radius + 0.95;
      if (dist < minDist && dist > 0.001) {
        const push = minDist - dist;
        player.x += (dx / dist) * push;
        player.z += (dz / dist) * push;
        player.speed *= 0.45;
      }
    }
  }

  return { update };
}
