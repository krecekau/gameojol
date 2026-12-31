import { WORLD_DEPTH, WORLD_WIDTH } from '../core/config.js';

const HALF_W = WORLD_WIDTH / 2 - 20;
const HALF_D = WORLD_DEPTH / 2 - 20;

export function stepMotorcyclePhysics(player, input, state, colliders, dt) {
  const engineLvl = state.save.upgrades.engine || 0;
  const accelLvl = state.save.upgrades.accel || 0;
  const handlingLvl = state.save.upgrades.handling || 0;
  const tankLvl = state.save.upgrades.tank || 0;

  // Kecepatan disesuaikan sedikit lebih kencang untuk peta lintas-distrik 1.6 km
  const maxSpeed = 28 + engineLvl * 4.8;
  const accelBase = 13.5 + accelLvl * 2.8;
  const reverseMax = -6.0;
  const brakeDecel = 21 + handlingLvl * 2.8;
  const rollingDrag = 3.8;

  const hasFuel = state.fuel > 0.1;
  const throttle = hasFuel ? input.throttle : 0;
  const brake = input.brake;

  if (throttle > 0.05) {
    const speedRatio = Math.max(0, player.speed / maxSpeed);
    const torqueCurve = 1.0 - speedRatio * 0.52;
    player.speed += accelBase * throttle * torqueCurve * dt;
  } else if (brake > 0.05) {
    if (player.speed > 0.4) {
      player.speed -= brakeDecel * brake * dt;
    } else {
      player.speed -= 6.5 * brake * dt;
    }
  } else {
    if (Math.abs(player.speed) < rollingDrag * dt) {
      player.speed = 0;
    } else {
      player.speed -= Math.sign(player.speed) * rollingDrag * dt;
    }
  }

  const cap = input.boost && hasFuel ? maxSpeed * 1.22 : maxSpeed;
  player.speed = Math.max(reverseMax, Math.min(cap, player.speed));

  const steerInput = input.steer;
  const steerResp = 8.5 + handlingLvl * 1.8;
  player.steerAngle += (steerInput - player.steerAngle) * Math.min(1, dt * steerResp);

  const speedFactor = Math.min(1, Math.abs(player.speed) / 3.4);
  const stability = 1.0 - Math.min(0.46, Math.abs(player.speed) / (maxSpeed * 1.9));
  const directionSign = player.speed >= -0.05 ? 1 : -1;
  const turnRate = (2.2 + handlingLvl * 0.22) * speedFactor * stability;
  player.heading -= player.steerAngle * turnRate * directionSign * dt;

  const targetLean = player.steerAngle * (0.36 + handlingLvl * 0.03) * speedFactor * directionSign;
  player.lean += (targetLean - player.lean) * Math.min(1, dt * 8.2);
  const bobAmp = Math.min(0.045, Math.abs(player.speed) * 0.0018);
  player.suspensionBob = Math.sin(performance.now() * 0.018) * bobAmp;

  const nextX = player.x + Math.sin(player.heading) * player.speed * dt;
  const nextZ = player.z + Math.cos(player.heading) * player.speed * dt;

  const radius = 1.05;
  let finalX = Math.max(-HALF_W, Math.min(HALF_W, nextX));
  let finalZ = Math.max(-HALF_D, Math.min(HALF_D, nextZ));

  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    const closestX = Math.max(c.minX, Math.min(finalX, c.maxX));
    const closestZ = Math.max(c.minZ, Math.min(finalZ, c.maxZ));
    const dx = finalX - closestX;
    const dz = finalZ - closestZ;
    const distSq = dx * dx + dz * dz;

    if (distSq < radius * radius) {
      const dist = Math.sqrt(distSq) || 0.001;
      const overlap = radius - dist;
      finalX += (dx / dist) * overlap;
      finalZ += (dz / dist) * overlap;
      player.speed *= 0.58;
    }
  }

  player.x = finalX;
  player.z = finalZ;

  const efficiency = Math.max(0.4, 1 - tankLvl * 0.16);
  const usage = (0.04 + Math.abs(player.speed) * 0.028) * efficiency;
  if (Math.abs(player.speed) > 0.25) {
    state.fuel = Math.max(0, state.fuel - usage * dt);
  }
}
