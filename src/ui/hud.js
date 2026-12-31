import {
  FUEL_KIOSKS,
  LANDMARKS,
  ROAD_PATHS,
  ROAD_PORTALS,
  ROUNDABOUTS,
  TARGET_EARNINGS,
  WORLD_DEPTH,
  WORLD_WIDTH
} from '../core/config.js';
import { formatClock } from '../core/state.js';
import { buildSmoothRoadCurves, isUsingCustomGeojson } from '../engine/roadMath.js';
import { formatRupiah } from '../core/storage.js';

export function createHud() {
  const hudEl = document.getElementById('hud');
  const elClock = document.getElementById('hud-clock');
  const elEarnings = document.getElementById('hud-earnings');
  const elTarget = document.getElementById('hud-target');
  const elRating = document.getElementById('hud-rating');
  const elSpeed = document.getElementById('hud-speed');
  const elFuelBar = document.getElementById('hud-fuel-bar');
  const elFuelText = document.getElementById('hud-fuel-text');
  const elStamBar = document.getElementById('hud-stamina-bar');
  const elStamText = document.getElementById('hud-stamina-text');
  const elBeam = document.getElementById('ind-beam');
  const elHorn = document.getElementById('ind-horn');
  const elFps = document.getElementById('ind-fps');
  const elObj = document.getElementById('hud-objective');
  const elObjTag = document.getElementById('objective-tag');
  const elObjText = document.getElementById('objective-text');
  const elObjDist = document.getElementById('objective-dist');
  const elToast = document.getElementById('hud-toast');
  const elInteract = document.getElementById('btn-interact');
  const elInteractText = document.getElementById('interact-text');
  const elTouchInteract = document.getElementById('tbtn-interact');
  const elBadge = document.getElementById('phone-badge');
  const elRadar = document.getElementById('radar-pill');
  const gpsCanvas = document.getElementById('hud-minimap-canvas');
  const gctx = gpsCanvas.getContext('2d');
  const smoothRoads = buildSmoothRoadCurves();

  elTarget.textContent = `/ ${formatRupiah(TARGET_EARNINGS)}`;
  let toastTimeout = null;
  let hornTimeout = null;

  function show(visible) {
    hudEl.classList.toggle('hidden', !visible);
  }

  function showToast(msg, type = 'normal', durationMs = 3200) {
    elToast.textContent = msg;
    elToast.className = `hud-toast ${type === 'danger' ? 'danger' : type === 'success' ? 'success' : ''}`;
    elToast.classList.remove('hidden');
    clearTimeout(toastTimeout);
    toastTimeout = setTimeout(() => elToast.classList.add('hidden'), durationMs);
  }

  function flashHorn() {
    elHorn.classList.add('on');
    clearTimeout(hornTimeout);
    hornTimeout = setTimeout(() => elHorn.classList.remove('on'), 280);
  }

  function setInteractPrompt(label) {
    const has = Boolean(label);
    elInteract.classList.toggle('hidden', !has);
    elTouchInteract?.classList.toggle('hidden', !has);
    if (has) elInteractText.textContent = label;
  }

  function drawHudGps(state) {
    const w = gpsCanvas.width;
    const h = gpsCanvas.height;
    gctx.fillStyle = '#040812';
    gctx.fillRect(0, 0, w, h);

    const toX = (wx) => ((wx + WORLD_WIDTH / 2) / WORLD_WIDTH) * w;
    const toY = (wz) => ((wz + WORLD_DEPTH / 2) / WORLD_DEPTH) * h;

    // Draw organic polyline roads from ROAD_PATHS
    gctx.lineCap = 'round';
    gctx.lineJoin = 'round';
    for (const road of smoothRoads) {
      const pts = road.sampled;
      if (!pts || pts.length < 2) continue;
      gctx.strokeStyle = road.kind === 'main' ? '#2c5282' : road.kind === 'ring' ? '#234268' : '#172e4a';
      gctx.lineWidth = road.kind === 'main' ? 3.5 : road.kind === 'ring' ? 2.6 : 1.7;
      gctx.beginPath();
      gctx.moveTo(toX(pts[0][0]), toY(pts[0][1]));
      for (let i = 1; i < pts.length; i += 1) {
        gctx.lineTo(toX(pts[i][0]), toY(pts[i][1]));
      }
      gctx.stroke();
    }

    // Draw central roundabouts
    for (const rb of (isUsingCustomGeojson() ? [] : ROUNDABOUTS)) {
      const rx = (rb.radius / WORLD_WIDTH) * w;
      const ry = (rb.radius / WORLD_DEPTH) * h;
      const r = Math.max(3.5, (rx + ry) * 0.5);
      gctx.strokeStyle = '#38bdf8';
      gctx.lineWidth = 1.8;
      gctx.beginPath();
      gctx.arc(toX(rb.x), toY(rb.z), r, 0, Math.PI * 2);
      gctx.stroke();
      gctx.fillStyle = '#0b192c';
      gctx.fill();
    }

    // Draw road portals (red barriers)
    gctx.fillStyle = '#ef4444';
    for (const pt of ROAD_PORTALS) {
      gctx.beginPath();
      gctx.arc(toX(pt.x), toY(pt.z), 2.3, 0, Math.PI * 2);
      gctx.fill();
    }

    // Draw Pertamini emergency fuel kiosks (cyan dots)
    gctx.fillStyle = '#22d3ee';
    for (const k of FUEL_KIOSKS) {
      gctx.beginPath();
      gctx.arc(toX(k.x), toY(k.z), 2.2, 0, Math.PI * 2);
      gctx.fill();
    }

    // Remote online players
    if (Array.isArray(state.remotePlayers)) {
      gctx.fillStyle = '#c084fc';
      for (const rp of state.remotePlayers) {
        gctx.beginPath();
        gctx.arc(toX(rp.x), toY(rp.z), 3.0, 0, Math.PI * 2);
        gctx.fill();
      }
    }

    // SPBU marker
    // Remote online players
    if (Array.isArray(state.remotePlayers)) {
      gctx.fillStyle = '#c084fc';
      for (const rp of state.remotePlayers) {
        gctx.beginPath();
        gctx.arc(toX(rp.x), toY(rp.z), 3.0, 0, Math.PI * 2);
        gctx.fill();
      }
    }

    gctx.fillStyle = '#38bdf8';
    gctx.beginPath();
    gctx.arc(toX(LANDMARKS.spbu.x), toY(LANDMARKS.spbu.z), 3.2, 0, Math.PI * 2);
    gctx.fill();

    // Active target marker & dashed route
    const o = state.currentOrder;
    if (o) {
      const target = o.phase === 'to_dropoff' ? o.dropoff : o.resto;
      gctx.setLineDash([3, 3]);
      gctx.strokeStyle = o.phase === 'to_dropoff' && o.isFake ? '#ef4444' : '#00f0ff';
      gctx.lineWidth = 1.6;
      gctx.beginPath();
      gctx.moveTo(toX(state.player.x), toY(state.player.z));
      gctx.lineTo(toX(target.x), toY(target.z));
      gctx.stroke();
      gctx.setLineDash([]);

      gctx.fillStyle = o.phase === 'to_dropoff' ? '#f43f5e' : '#f59e0b';
      gctx.beginPath();
      gctx.arc(toX(target.x), toY(target.z), 4, 0, Math.PI * 2);
      gctx.fill();
    }

    // Player arrow
    gctx.save();
    gctx.translate(toX(state.player.x), toY(state.player.z));
    gctx.rotate(-state.player.heading + Math.PI);
    gctx.fillStyle = '#22c55e';
    gctx.beginPath();
    gctx.moveTo(0, -5);
    gctx.lineTo(4, 4);
    gctx.lineTo(-4, 4);
    gctx.closePath();
    gctx.fill();
    gctx.restore();
  }

  function update(state, targetInfo) {
    elClock.textContent = formatClock(state.clockMinutes);
    elEarnings.textContent = formatRupiah(state.earnings);
    elRating.textContent = state.rating.toFixed(1);
    elSpeed.textContent = String(Math.round(Math.abs(state.player.speed) * 4.2));

    const f = Math.round(state.fuel);
    elFuelBar.style.width = `${f}%`;
    elFuelText.textContent = `${f}%`;

    const s = Math.round(state.stamina);
    elStamBar.style.width = `${s}%`;
    elStamText.textContent = `${s}%`;

    elBeam.textContent = state.highBeam ? 'LAMPU JAUH' : 'LAMPU DEKAT';
    elBeam.className = `ind-pill ${state.highBeam ? 'high' : 'on'}`;
    elFps.textContent = `${Math.round(state.fps)} FPS`;

    // Anomaly Radar Pill
    const warn = Math.max(state.horrorLevel, state.radarWarning);
    if (warn > 0.55) {
      elRadar.textContent = 'ANOMALI!';
      elRadar.className = 'radar-pill danger';
    } else if (warn > 0.22) {
      elRadar.textContent = 'WASPADA';
      elRadar.className = 'radar-pill warn';
    } else {
      elRadar.textContent = 'AMAN';
      elRadar.className = 'radar-pill';
    }

    if (state.unreadBadge > 0) {
      elBadge.textContent = String(state.unreadBadge);
      elBadge.classList.remove('hidden');
    } else {
      elBadge.classList.add('hidden');
    }

    if (targetInfo) {
      elObj.classList.remove('hidden');
      elObjTag.textContent = targetInfo.tag;
      elObjTag.className = `obj-tag ${targetInfo.anomaly ? 'anomaly' : ''}`;
      elObjText.textContent = targetInfo.text;
      elObjDist.textContent = `${targetInfo.dist} m`;
    } else {
      elObj.classList.add('hidden');
    }

    drawHudGps(state);
  }

  return { show, showToast, flashHorn, setInteractPrompt, update };
}
