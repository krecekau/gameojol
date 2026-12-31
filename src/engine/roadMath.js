import * as THREE from 'three';
import { ROAD_PATHS, ROUNDABOUTS } from '../core/config.js';

/**
 * Single Source of Truth untuk geometri jalan kurva halus (CatmullRomCurve3)
 * Sepenuhnya memakai peta organik 24-ruas Jakarta di src/core/config.js (mengabaikan jakarta.geojson).
 */

export function isUsingCustomGeojson() {
  return false;
}

export function getCustomSpawn() {
  return null;
}

export function getActiveRoadPaths() {
  return ROAD_PATHS;
}

export function buildSmoothRoadCurves() {
  return ROAD_PATHS.map((road) => {
    const vectors = road.pts.map(([x, z]) => new THREE.Vector3(x, 0, z));
    const curve = new THREE.CatmullRomCurve3(vectors, false, 'centripetal', 0.42);
    const totalLen = Math.max(1, curve.getLength());
    const divisions = Math.max(12, Math.min(90, Math.round(totalLen / 12)));
    const sampled = curve.getPoints(divisions).map((v) => [v.x, v.z]);
    return {
      ...road,
      curve,
      length: totalLen,
      sampled
    };
  });
}

export function distToSegment2D(px, pz, x1, z1, x2, z2) {
  const dx = x2 - x1;
  const dz = z2 - z1;
  const lenSq = dx * dx + dz * dz;
  if (lenSq < 0.001) return Math.hypot(px - x1, pz - z1);
  let t = ((px - x1) * dx + (pz - z1) * dz) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (x1 + t * dx), pz - (z1 + t * dz));
}

export function hasRoadClearance(smoothRoads, x, z, radius = 4, margin = 2.0) {
  for (let i = 0; i < smoothRoads.length; i++) {
    const road = smoothRoads[i];
    const minDist = road.width / 2 + road.sidewalk + radius + margin;
    const pts = road.sampled;
    for (let j = 0; j < pts.length - 1; j++) {
      if (distToSegment2D(x, z, pts[j][0], pts[j][1], pts[j + 1][0], pts[j + 1][1]) < minDist) {
        return false;
      }
    }
  }
  for (const rb of ROUNDABOUTS) {
    if (Math.hypot(x - rb.x, z - rb.z) < rb.radius + radius + margin) return false;
  }
  return true;
}

export function buildRibbonGeometry(curve, totalWidth, divisions, y = 0.04, uvTileLen = 14) {
  const positions = [];
  const uvs = [];
  const indices = [];
  const half = totalWidth / 2;
  const totalLen = Math.max(1, curve.getLength());

  for (let i = 0; i <= divisions; i++) {
    const t = i / divisions;
    const pt = curve.getPointAt(t);
    const tan = curve.getTangentAt(t);
    const nx = -tan.z;
    const nz = tan.x;
    const nLen = Math.hypot(nx, nz) || 1;
    const rx = (nx / nLen) * half;
    const rz = (nz / nLen) * half;

    positions.push(pt.x - rx, y, pt.z - rz);
    positions.push(pt.x + rx, y, pt.z + rz);

    const v = (t * totalLen) / uvTileLen;
    uvs.push(0, v, 1, v);

    if (i < divisions) {
      const base = i * 2;
      // CCW winding so normal always points UP (+Y) in Three.js
      indices.push(base, base + 1, base + 2);
      indices.push(base + 1, base + 3, base + 2);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
