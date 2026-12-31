import {
  FUEL_KIOSKS,
  LANDMARKS,
  ROAD_PATHS,
  ROAD_PORTALS,
  ROUNDABOUTS,
  WORLD_DEPTH,
  WORLD_WIDTH
} from '../core/config.js';
import { formatClock } from '../core/state.js';
import { buildSmoothRoadCurves, isUsingCustomGeojson } from '../engine/roadMath.js';
import { formatRupiah } from '../core/storage.js';

export function createPhoneUI(handlers) {
  const overlay = document.getElementById('phone-overlay');
  const elClock = document.getElementById('ph-clock');
  const elSignal = document.getElementById('ph-signal');
  const elBattery = document.getElementById('ph-battery');
  const elEarnings = document.getElementById('ph-earnings');
  const elRating = document.getElementById('ph-rating');
  const elOrderContent = document.getElementById('ph-order-content');
  const elDone = document.getElementById('ph-done');
  const elRejects = document.getElementById('ph-rejects');
  const elAnomalies = document.getElementById('ph-anomalies');
  const elChatHeader = document.getElementById('ph-chat-header');
  const elChatList = document.getElementById('ph-chat-list');
  const minimap = document.getElementById('minimap-canvas');
  const mctx = minimap.getContext('2d');
  const smoothRoads = buildSmoothRoadCurves();

  document.querySelectorAll('.ph-tab[data-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      handlers.onTabChange?.(tab);
      setTab(tab);
    });
  });

  document.getElementById('btn-ph-upgrade')?.addEventListener('click', () => {
    handlers.onOpenGarage?.();
  });

  document.getElementById('btn-close-phone')?.addEventListener('click', () => {
    handlers.onClose?.();
  });

  function setTab(tab) {
    document.querySelectorAll('.ph-tab[data-tab]').forEach((b) => {
      b.classList.toggle('active', b.dataset.tab === tab);
    });
    document.querySelectorAll('.ph-panel').forEach((p) => {
      p.classList.toggle('active', p.id === `tab-${tab}`);
    });
  }

  function setOpen(open) {
    overlay.classList.toggle('hidden', !open);
  }

  function renderOrderCard(state) {
    const o = state.currentOrder;
    if (!o) {
      elOrderContent.innerHTML = `
        <h4>Menunggu Orderan Masuk…</h4>
        <p style="color:#93a4bc">Tetap di jalan utama. Notifikasi akan berbunyi saat ada pesanan baru.</p>
      `;
      return;
    }

    const phaseLabel =
      o.phase === 'offer'
        ? 'ORDER BARU MASUK'
        : o.phase === 'to_resto'
          ? 'MENUJU RESTO'
          : 'ANTAR KE PELANGGAN';

    let actionsHtml = '';
    if (o.phase === 'offer') {
      actionsHtml = `
        <div class="ph-order-actions">
          <button id="btn-accept-order" class="btn-primary">TERIMA</button>
          <button id="btn-reject-order" class="btn-danger" ${state.rejectsLeft <= 0 ? 'disabled' : ''}>
            TOLAK (${state.rejectsLeft})
          </button>
        </div>
      `;
    } else if (o.phase === 'to_dropoff' && o.isFake) {
      actionsHtml = `
        <div class="ph-order-actions">
          <button id="btn-cancel-fake" class="btn-danger">Batalkan Darurat (-Rating)</button>
        </div>
      `;
    }

    elOrderContent.innerHTML = `
      <div style="font-size:10px;font-weight:800;color:#00f0ff;margin-bottom:4px">${phaseLabel}</div>
      <h4>${o.customer}</h4>
      <div style="color:#e2e8f0;font-weight:600">${o.item}</div>
      <div class="ph-order-meta">
        <div><small>Resto</small><strong>${o.resto.name}</strong></div>
        <div><small>Tarif</small><strong style="color:#4ade80">Rp ${formatRupiah(o.pay)}</strong></div>
        <div><small>Tujuan</small><strong>${o.dropoff.name}</strong></div>
        <div><small>Jarak</small><strong>~${o.distMeters} m</strong></div>
      </div>
      ${o.note ? `<div class="ph-order-note">Catatan: "${o.note}"</div>` : ''}
      ${actionsHtml}
    `;

    elOrderContent.querySelector('#btn-accept-order')?.addEventListener('click', () => handlers.onAcceptOrder?.());
    elOrderContent.querySelector('#btn-reject-order')?.addEventListener('click', () => handlers.onRejectOrder?.());
    elOrderContent.querySelector('#btn-cancel-fake')?.addEventListener('click', () => handlers.onCancelFake?.());
  }

  function renderChat(state) {
    const o = state.currentOrder;
    elChatHeader.textContent = o ? `Chat — ${o.customer}` : 'Tidak ada order aktif';
    elChatList.innerHTML = state.chatHistory
      .map(
        (m) =>
          `<div class="chat-bubble ${m.creepy ? 'creepy' : ''} ${m.system ? 'system' : ''}">${m.text}</div>`
      )
      .join('');
  }

  function drawMinimap(state) {
    const w = minimap.width;
    const h = minimap.height;
    mctx.fillStyle = '#050a14';
    mctx.fillRect(0, 0, w, h);

    const toX = (wx) => ((wx + WORLD_WIDTH / 2) / WORLD_WIDTH) * w;
    const toY = (wz) => ((wz + WORLD_DEPTH / 2) / WORLD_DEPTH) * h;

    // Draw organic polyline roads from ROAD_PATHS
    mctx.lineCap = 'round';
    mctx.lineJoin = 'round';
    for (const road of smoothRoads) {
      const pts = road.sampled;
      if (!pts || pts.length < 2) continue;
      mctx.strokeStyle = road.kind === 'main' ? '#2c5282' : road.kind === 'ring' ? '#234268' : '#172e4a';
      mctx.lineWidth = road.kind === 'main' ? 5.5 : road.kind === 'ring' ? 4.0 : 2.5;
      mctx.beginPath();
      mctx.moveTo(toX(pts[0][0]), toY(pts[0][1]));
      for (let i = 1; i < pts.length; i += 1) {
        mctx.lineTo(toX(pts[i][0]), toY(pts[i][1]));
      }
      mctx.stroke();
    }

    // Draw central roundabouts
    for (const rb of (isUsingCustomGeojson() ? [] : ROUNDABOUTS)) {
      const rx = (rb.radius / WORLD_WIDTH) * w;
      const ry = (rb.radius / WORLD_DEPTH) * h;
      const r = Math.max(5.5, (rx + ry) * 0.5);
      mctx.strokeStyle = '#38bdf8';
      mctx.lineWidth = 2.6;
      mctx.beginPath();
      mctx.arc(toX(rb.x), toY(rb.z), r, 0, Math.PI * 2);
      mctx.stroke();
      mctx.fillStyle = '#0b192c';
      mctx.fill();
    }

    // Draw road portals (red barriers)
    mctx.fillStyle = '#ef4444';
    for (const pt of ROAD_PORTALS) {
      mctx.beginPath();
      mctx.arc(toX(pt.x), toY(pt.z), 3.6, 0, Math.PI * 2);
      mctx.fill();
    }

    // Draw Pertamini emergency fuel kiosks (cyan dots)
    mctx.fillStyle = '#22d3ee';
    for (const k of FUEL_KIOSKS) {
      mctx.beginPath();
      mctx.arc(toX(k.x), toY(k.z), 3.4, 0, Math.PI * 2);
      mctx.fill();
    }

    // Remote online players
    if (Array.isArray(state.remotePlayers)) {
      mctx.fillStyle = '#c084fc';
      for (const rp of state.remotePlayers) {
        mctx.beginPath();
        mctx.arc(toX(rp.x), toY(rp.z), 4.5, 0, Math.PI * 2);
        mctx.fill();
      }
    }

    // SPBU marker
    // Remote online players
    if (Array.isArray(state.remotePlayers)) {
      mctx.fillStyle = '#c084fc';
      for (const rp of state.remotePlayers) {
        mctx.beginPath();
        mctx.arc(toX(rp.x), toY(rp.z), 4.5, 0, Math.PI * 2);
        mctx.fill();
      }
    }

    mctx.fillStyle = '#38bdf8';
    mctx.beginPath();
    mctx.arc(toX(LANDMARKS.spbu.x), toY(LANDMARKS.spbu.z), 4.8, 0, Math.PI * 2);
    mctx.fill();

    const o = state.currentOrder;
    if (o) {
      const target = o.phase === 'to_dropoff' ? o.dropoff : o.resto;
      mctx.setLineDash([4, 4]);
      mctx.strokeStyle = o.phase === 'to_dropoff' && o.isFake ? '#ef4444' : '#00f0ff';
      mctx.lineWidth = 2;
      mctx.beginPath();
      mctx.moveTo(toX(state.player.x), toY(state.player.z));
      mctx.lineTo(toX(target.x), toY(target.z));
      mctx.stroke();
      mctx.setLineDash([]);

      mctx.fillStyle = '#f59e0b';
      mctx.beginPath();
      mctx.arc(toX(o.resto.x), toY(o.resto.z), 5, 0, Math.PI * 2);
      mctx.fill();

      mctx.fillStyle = '#f43f5e';
      mctx.beginPath();
      mctx.arc(toX(o.dropoff.x), toY(o.dropoff.z), 5.5, 0, Math.PI * 2);
      mctx.fill();
    }

    const px = toX(state.player.x);
    const py = toY(state.player.z);
    mctx.save();
    mctx.translate(px, py);
    mctx.rotate(-state.player.heading + Math.PI);
    mctx.fillStyle = '#22c55e';
    mctx.beginPath();
    mctx.moveTo(0, -7);
    mctx.lineTo(5, 6);
    mctx.lineTo(-5, 6);
    mctx.closePath();
    mctx.fill();
    mctx.restore();
  }

  let lastOrderSig = '';
  function update(state) {
    elClock.textContent = formatClock(state.clockMinutes);
    elBattery.textContent = `🔋 ${Math.round(state.battery)}%`;
    if (state.signalStrength === 0) {
      elSignal.textContent = 'NO SIGNAL ✕';
      elSignal.className = 'signal-bad';
    } else if (state.signalStrength === 1) {
      elSignal.textContent = 'E ▮▯▯';
      elSignal.className = 'signal-bad';
    } else {
      elSignal.textContent = '5G ▮▮▮';
      elSignal.className = 'signal-ok';
    }

    elEarnings.textContent = `Rp ${formatRupiah(state.earnings)}`;
    elRating.textContent = `★ ${state.rating.toFixed(1)}`;
    elDone.textContent = String(state.ordersCompleted);
    elRejects.textContent = String(state.rejectsLeft);
    elAnomalies.textContent = String(state.anomaliesSurvived);

    const sig = state.currentOrder
      ? `${state.currentOrder.id}:${state.currentOrder.phase}:${state.rejectsLeft}`
      : `none:${state.rejectsLeft}`;
    if (sig !== lastOrderSig) {
      lastOrderSig = sig;
      renderOrderCard(state);
      renderChat(state);
    }

    if (state.phoneOpen && state.phoneTab === 'map') {
      drawMinimap(state);
    }
  }

  return { setOpen, setTab, update, forceRefresh: () => { lastOrderSig = ''; } };
}
