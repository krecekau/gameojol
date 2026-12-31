import './style.css';
import {
  GAME_SECONDS_PER_HOUR,
  LANDMARKS,
  MAX_REJECTS,
  SHIFT_END_MIN,
  SHIFT_START_MIN,
  TARGET_EARNINGS
} from './core/config.js';
import { FUEL_KIOSKS, ROAD_PORTALS } from './core/config.js';
import { createInitialState, formatClock, saveProfile } from './core/state.js';
import { formatRupiah } from './core/storage.js';
import { createAnomalySystem } from './engine/anomalies.js';
import { createMotorcycleRig } from './engine/motorcycle.js';
import { stepMotorcyclePhysics } from './engine/physics.js';
import { createPostFx } from './engine/postFx.js';
import { createSceneManager } from './engine/sceneManager.js';
import { createPedestrianSystem } from './engine/pedestrians.js';
import { createTrafficSystem } from './engine/traffic.js';
import { getCustomSpawn } from './engine/roadMath.js';
import { buildWorld } from './engine/worldBuilder.js';
import { createAudioEngine } from './systems/audio.js';
import { fetchRemoteLeaderboard, fetchRemoteOrders, submitScore } from './systems/gasClient.js';
import { createInputController } from './systems/input.js';
import { generateNextOrder, setRemoteOrders } from './systems/orders.js';
import { createGarageModal } from './ui/garageModal.js';
import { createDevGui } from './ui/devGui.js';
import { createTutorialOverlay } from './ui/tutorialOverlay.js';
import { createHud } from './ui/hud.js';
import { createMultiplayerSystem } from './systems/multiplayer.js';
import { createMultiplayerPanel } from './ui/multiplayerPanel.js';
import { createSideQuests, checkSideQuests } from './systems/sideQuests.js';
import { createMobaMiniGame } from './ui/mobaGame.js';
import { createPhoneUI } from './ui/phoneUI.js';
import { createScreens } from './ui/screens.js';

const state = createInitialState();
const canvas = document.getElementById('game-canvas');

// Engine initialization
const sceneMgr = createSceneManager(canvas, state.activeGraphics);
const world = buildWorld(sceneMgr.scene, sceneMgr.getCurrentPreset().rainCount);
const traffic = createTrafficSystem(sceneMgr.scene);
const pedestrians = createPedestrianSystem(sceneMgr.scene);
const moto = createMotorcycleRig(sceneMgr.scene, state.save);
const anomalies = createAnomalySystem(sceneMgr.scene);
const postFx = createPostFx();
const audio = createAudioEngine();
const hud = createHud();
createDevGui(sceneMgr, state, audio);
const tutorial = createTutorialOverlay(state, () => saveProfile(state));
let mpPanel = null;
const mp = createMultiplayerSystem(sceneMgr.scene, state, (ev) => {
  mpPanel?.updateEvent(ev);
  if (ev.type === 'join') hud.showToast(`${ev.name} bergabung ke kota!`, 'success', 2600);
  if (ev.type === 'horn') hud.showToast(`${ev.name} membunyikan klakson!`, 'normal', 1800);
});
mpPanel = createMultiplayerPanel(mp);
let sideQuests = createSideQuests();
let honkedThisFrame = false;
let isTabPaused = false;
let deliveryStreak = 0;
document.addEventListener('visibilitychange', () => {
  isTabPaused = document.hidden;
  if (isTabPaused) audio.update(0, 0, false);
});
const moba = createMobaMiniGame(document.getElementById('moba-canvas'), () => {
  state.earnings += 15000;
  state.save.bankBalance += 15000;
  saveProfile(state);
  audio.playSuccess();
  hud.showToast('VICTORY ML-2099! +Rp 15.000 masuk saldo!', 'success', 3600);
});
document.getElementById('btn-moba-skill')?.addEventListener('click', () => moba.fireSkill());
document.getElementById('btn-moba-reset')?.addEventListener('click', () => moba.reset());

let contextualAction = null;

// UI Modules
const phone = createPhoneUI({
  onTabChange: (tab) => {
    state.phoneTab = tab;
    if (tab === 'moba' && state.phoneOpen) moba.start(); else moba.stop();
    if (tab === 'quests') renderQuestList();
  },
  onClose: () => togglePhone(false),
  onOpenGarage: () => {
    if (Math.abs(state.player.speed) > 0.5 && state.mode === 'playing') {
      hud.showToast('Berhenti dulu untuk membuka menu upgrade', 'danger', 2400);
      return;
    }
    garage.open();
  },
  onAcceptOrder: () => acceptOrder(),
  onRejectOrder: () => rejectOrder(),
  onCancelFake: () => cancelFakeOrder()
});

const garage = createGarageModal(state, () => {
  moto.applyCustomization(state.save);
  saveProfile(state);
});

const screens = createScreens(state, {
  onSaveSettings: async () => {
    if (state.save.graphics !== 'auto') {
      state.activeGraphics = state.save.graphics;
      sceneMgr.applyQuality(state.activeGraphics);
    }
    input.applyTouchMode(state.save.touchMode);
    saveProfile(state);
    await syncBackendOrders();
  }
});

const input = createInputController({
  onTogglePhone: () => {
    if (state.mode === 'playing') togglePhone(!state.phoneOpen);
  },
  onToggleBeam: () => {
    if (state.mode !== 'playing') return;
    state.highBeam = !state.highBeam;
  },
  onHorn: () => {
    if (state.mode !== 'playing') return;
    audio.unlock();
    audio.playHorn();
    hud.flashHorn();
    honkedThisFrame = true;
    mp.notifyHorn();

    const banished = pedestrians.tryHonkBanish(state.player);
    if (banished > 0) {
      const bonus = banished * 10000;
      state.earnings += bonus;
      state.save.bankBalance += bonus;
      saveProfile(state);
      audio.playHornBanish();
      hud.showToast(
        `Anomali terusir klakson (${banished})! +Rp ${formatRupiah(bonus)}`,
        'success',
        3400
      );
    } else if (state.chaseActive && state.activeHorrorTimer > 1.5) {
      state.activeHorrorTimer = Math.max(1.0, state.activeHorrorTimer - 2.2);
      hud.showToast('Klakson melemahkan pengejaran anomali!', 'normal', 2000);
    }
  },
  onInteract: () => {
    if (state.mode === 'playing' && contextualAction) {
      contextualAction();
    }
  }
});
input.applyTouchMode(state.save.touchMode);

// Rotate hint check for portrait mobile
const rotateHint = document.getElementById('rotate-hint');
let dismissRotate = false;
function checkOrientation() {
  const isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const isPortrait = window.innerHeight > window.innerWidth;
  rotateHint.classList.toggle('hidden', !isTouch || !isPortrait || dismissRotate);
}
window.addEventListener('resize', checkOrientation);
document.getElementById('btn-dismiss-rotate')?.addEventListener('click', () => {
  dismissRotate = true;
  checkOrientation();
});
checkOrientation();

// Buttons binding
document.getElementById('btn-start')?.addEventListener('click', startShift);
document.getElementById('btn-restart')?.addEventListener('click', startShift);
document.getElementById('btn-open-garage-title')?.addEventListener('click', () => garage.open());
document.getElementById('btn-end-garage')?.addEventListener('click', () => garage.open());
document.getElementById('btn-hud-garage')?.addEventListener('click', () => garage.open());
document.getElementById('btn-open-settings-title')?.addEventListener('click', () => screens.openSettings());
document.getElementById('btn-hud-settings')?.addEventListener('click', () => screens.openSettings());
document.getElementById('btn-phone-toggle')?.addEventListener('click', () => togglePhone(!state.phoneOpen));
document.getElementById('btn-interact')?.addEventListener('click', () => contextualAction?.());

document.getElementById('btn-fullscreen')?.addEventListener('click', () => {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen?.().catch(() => {});
  } else {
    document.exitFullscreen?.().catch(() => {});
  }
});

document.getElementById('btn-audio-toggle')?.addEventListener('click', (e) => {
  audio.unlock();
  const muted = audio.toggleMute();
  e.currentTarget.textContent = muted ? '🔇' : '🔊';
});


function renderQuestList() {
  const el = document.getElementById('ph-quest-list');
  if (!el) return;
  el.innerHTML = sideQuests.map((q) => `
    <div class="chat-bubble" style="border-color:${q.done ? 'rgba(34,197,94,0.6)' : 'rgba(0,240,255,0.28)'}">
      <strong style="color:${q.done ? '#4ade80' : '#00f0ff'}">${q.done ? '✓ ' : ''}${q.title}</strong>
      <div style="font-size:11px;color:#cbd5e1;margin:2px 0">${q.desc}</div>
      <small style="color:#fde047">Hadiah: Rp ${formatRupiah(q.reward)} (${q.progress}/${q.goal})</small>
    </div>
  `).join('');
}

function togglePhone(open) {
  if (open && state.mode === 'playing' && Math.abs(state.player.speed) > 0.5) {
    hud.showToast('Berhenti dulu untuk membuka HP', 'danger', 2400);
    return;
  }
  state.phoneOpen = open;
  phone.setOpen(open);
  if (open) {
    state.unreadBadge = 0;
    if (state.phoneTab === 'moba') moba.start();
    renderQuestList();
  } else {
    moba.stop();
  }
}

async function syncBackendOrders() {
  const res = await fetchRemoteOrders(state.save.gasUrl);
  if (res.ok) {
    setRemoteOrders(res.orders);
    screens.setBackendStatus(`Terhubung ke Google Sheets (${res.orders.length} order dinamis)`);
  } else {
    screens.setBackendStatus('Mode Offline — menggunakan database order lokal');
  }
}
syncBackendOrders();

function startShift() {
  audio.unlock();
  state.save.driverName = screens.getDriverName();
  saveProfile(state);

  state.mode = 'playing';
  state.clockMinutes = SHIFT_START_MIN;
  state.elapsedSeconds = 0;
  state.earnings = 0;
  state.rating = 5.0;
  state.fuel = 100;
  state.stamina = 100;
  state.battery = 96;
  state.signalStrength = 3;
  state.rejectsLeft = MAX_REJECTS;
  state.ordersCompleted = 0;
  state.anomaliesSurvived = 0;
  deliveryStreak = 0;
  sideQuests = createSideQuests();
  state.currentOrder = null;
  state.chatHistory = [{ text: 'Shift malam dimulai. Waspadai orderan mencurigakan.', system: true }];
  state.horrorLevel = 0;
  state.activeHorrorTimer = 0;
  state.chaseActive = false;
  state.nextOrderCooldown = 2.0;
  const customSpawn = getCustomSpawn();
  state.player.x = customSpawn ? customSpawn.x : 0;
  state.player.z = customSpawn ? customSpawn.z : 8;
  state.player.heading = customSpawn ? customSpawn.heading : Math.PI;
  state.player.speed = 0;
  state.player.lean = 0;

  anomalies.hide();
  world.setBeacon(0, 0, '#22c55e', false);
  phone.forceRefresh();
  togglePhone(false);
  screens.showTitle(false);
  screens.hideEndScreen();
  hud.show(true);
  hud.showToast('Selamat bertugas! Cek HP (Tab) untuk orderan masuk.', 'success', 3800);
  if (!state.save.tutorialDone) tutorial.show();
}

function spawnOrderOffer() {
  const order = generateNextOrder();
  state.currentOrder = order;
  state.chatHistory = [
    { text: `Order masuk dari ${order.customer}`, system: true },
    { text: order.chat, creepy: order.isFake }
  ];
  state.unreadBadge = state.phoneOpen ? 0 : 1;
  phone.forceRefresh();
  audio.playOrderNotif(order.isFake);

  if (order.isFake) {
    hud.showToast('📱 Order masuk… nada notifikasi terdengar janggal.', 'danger', 3400);
  } else {
    hud.showToast(`📱 Order baru: ${order.item} (${formatRupiah(order.pay)})`, 'normal', 3200);
  }
}

function acceptOrder() {
  if (!state.currentOrder || state.currentOrder.phase !== 'offer') return;
  state.currentOrder.phase = 'to_resto';
  phone.forceRefresh();
  phone.setTab('map');
  hud.showToast(`Ambil pesanan di ${state.currentOrder.resto.name}`, 'success');
  world.setBeacon(state.currentOrder.resto.x, state.currentOrder.resto.z, '#f59e0b', true);
}

function rejectOrder() {
  if (!state.currentOrder || state.rejectsLeft <= 0) return;
  const wasFake = state.currentOrder.isFake;
  state.rejectsLeft -= 1;
  state.rating = Math.max(1.0, state.rating - (wasFake ? 0.05 : 0.25));
  state.currentOrder = null;
  state.nextOrderCooldown = 3.5;
  world.setBeacon(0, 0, '#22c55e', false);
  phone.forceRefresh();
  hud.showToast(
    wasFake ? 'Naluri tepat! Kamu menolak orderan anomali.' : 'Orderan ditolak. Rating sedikit turun.',
    wasFake ? 'success' : 'normal'
  );
}

function cancelFakeOrder() {
  if (!state.currentOrder) return;
  state.rating = Math.max(1.0, state.rating - 0.35);
  state.currentOrder = null;
  state.activeHorrorTimer = 0;
  state.chaseActive = false;
  anomalies.hide();
  world.setBeacon(0, 0, '#22c55e', false);
  state.nextOrderCooldown = 4.5;
  phone.forceRefresh();
  hud.showToast('Orderan dibatalkan darurat. Cepat menjauh!', 'danger');
}

function completePickup() {
  const o = state.currentOrder;
  if (!o) return;
  o.phase = 'to_dropoff';
  phone.forceRefresh();
  world.setBeacon(o.dropoff.x, o.dropoff.z, o.isFake ? '#ef4444' : '#22c55e', true);

  if (o.isFake) {
    state.horrorLevel = Math.max(state.horrorLevel, 0.32);
    state.chatHistory.push({
      text: 'Cepat ya Mas… udara di sini tiba-tiba dingin sekali.',
      creepy: true
    });
    hud.showToast('Pesanan diambil. Kabut di depan mulai menebal…', 'danger', 3800);
  } else {
    hud.showToast(`Pesanan diambil! Antar ke ${o.dropoff.name}`, 'success');
  }
  audio.playSuccess();
}

function completeDropoff() {
  const o = state.currentOrder;
  if (!o) return;

  const streakBonus = !o.isFake ? Math.round(o.pay * Math.min(0.5, deliveryStreak * 0.1)) : 0;
  const tipBonus = (state.save.boxTier === 'pro' ? Math.round(o.pay * 0.2) : 0) + streakBonus;
  const totalPay = o.pay + tipBonus;
  state.earnings += totalPay;
  state.save.bankBalance += totalPay;
  state.ordersCompleted += 1;
  saveProfile(state);

  if (o.isFake) {
    deliveryStreak = 0;
    state.anomaliesSurvived += 1;
    state.chaseActive = true;
    state.activeHorrorTimer = 11.5; // Pengejaran singkat
    state.horrorLevel = 0.85;
    anomalies.triggerChase(state.player);
    hud.showToast('⚠️ ANOMALI TERPICU! TANCAP GAS, JANGAN MENOLEH!', 'danger', 4500);
    audio.playJumpscare();
  } else {
    deliveryStreak += 1;
    state.rating = Math.min(5.0, state.rating + 0.08);
    state.stamina = Math.min(100, state.stamina + 14);
    audio.playSuccess();
    hud.showToast(`+Rp ${formatRupiah(totalPay)} masuk! Streak x${deliveryStreak}.`, 'success');
  }

  state.currentOrder = null;
  state.nextOrderCooldown = 5.0;
  world.setBeacon(0, 0, '#22c55e', false);
  phone.forceRefresh();
}

async function finishShift(victory, reason) {
  state.mode = 'ended';
  state.chaseActive = false;
  anomalies.hide();
  hud.show(false);
  togglePhone(false);

  const entry = {
    name: state.save.driverName || 'Raka',
    earnings: state.earnings,
    timeLabel: formatClock(state.clockMinutes),
    rating: Number(state.rating.toFixed(1)),
    date: new Date().toLocaleDateString('id-ID')
  };

  // Update local leaderboard
  state.save.leaderboard.push(entry);
  state.save.leaderboard.sort((a, b) => b.earnings - a.earnings);
  state.save.leaderboard = state.save.leaderboard.slice(0, 12);
  saveProfile(state);

  // Sync to Google Sheets if configured
  submitScore(state.save.gasUrl, entry);
  const remoteLb = await fetchRemoteLeaderboard(state.save.gasUrl);
  const boardToShow = remoteLb && remoteLb.length > 0 ? remoteLb : state.save.leaderboard;

  screens.showEndScreen(victory, reason, boardToShow);
}

// Main game loop
let lastTs = performance.now();
let fpsAccum = 0;
let fpsFrames = 0;
let autoQualityTimer = 0;
let lightningCooldown = 14 + Math.random() * 14;

function loop(ts) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.05, (ts - lastTs) / 1000);
  lastTs = ts;
  const timeSec = ts / 1000;

  // FPS tracking & Auto quality adjustment
  fpsAccum += dt;
  fpsFrames += 1;
  if (fpsAccum >= 0.6) {
    state.fps = fpsFrames / fpsAccum;
    fpsAccum = 0;
    fpsFrames = 0;
  }

  if (state.save.graphics === 'auto' && state.mode === 'playing') {
    autoQualityTimer += dt;
    if (autoQualityTimer > 6) {
      autoQualityTimer = 0;
      if (state.fps < 28 && state.activeGraphics !== 'low') {
        state.activeGraphics = 'low';
        sceneMgr.applyQuality('low');
      } else if (state.fps > 52 && state.activeGraphics === 'low') {
        state.activeGraphics = 'medium';
        sceneMgr.applyQuality('medium');
      }
    }
  }

  if (state.mode === 'playing' && !isTabPaused) {
    state.elapsedSeconds += dt;
    state.clockMinutes += (dt / GAME_SECONDS_PER_HOUR) * 60;

    // Input & physics
    const ctrl = input.poll();
    stepMotorcyclePhysics(state.player, ctrl, state, world.colliders, dt);
    if (state.phoneOpen && Math.abs(state.player.speed) > 1.2) {
      state.phoneOpen = false;
      phone.setOpen(false);
    }

    // Order spawning
    if (!state.currentOrder) {
      state.nextOrderCooldown -= dt;
      if (state.nextOrderCooldown <= 0) {
        spawnOrderOffer();
      }
    }

    // Contextual interact check (Resto, Dropoff, SPBU)
    contextualAction = null;
    let promptLabel = '';
    let targetInfo = null;

    if (state.currentOrder && state.currentOrder.phase === 'to_resto') {
      const r = state.currentOrder.resto;
      const d = Math.hypot(state.player.x - r.x, state.player.z - r.z);
      targetInfo = { tag: 'RESTO', text: r.name, dist: Math.round(d * 4.5), anomaly: false };
      if (d < 8.5) {
        promptLabel = `Ambil Pesanan (${r.name})`;
        contextualAction = completePickup;
      }
    } else if (state.currentOrder && state.currentOrder.phase === 'to_dropoff') {
      const drop = state.currentOrder.dropoff;
      const d = Math.hypot(state.player.x - drop.x, state.player.z - drop.z);
      targetInfo = {
        tag: state.currentOrder.isFake ? 'LOKASI SEPI' : 'ANTAR',
        text: drop.name,
        dist: Math.round(d * 4.5),
        anomaly: state.currentOrder.isFake
      };
      if (state.currentOrder.isFake && d < 28) {
        state.horrorLevel = Math.max(state.horrorLevel, 0.35 + (1 - d / 28) * 0.45);
      }
      if (d < 8.5) {
        promptLabel = `Selesaikan Antar`;
        contextualAction = completeDropoff;
      }
    }

    // SPBU Refuel
    const distFuel = Math.hypot(state.player.x - LANDMARKS.spbu.x, state.player.z - LANDMARKS.spbu.z);
    if (!promptLabel && distFuel < 9.5 && state.fuel < 96) {
      promptLabel = 'Isi Bensin Gratis (SPBU)';
      contextualAction = () => {
        state.fuel = 100;
        audio.playSuccess();
        hud.showToast('Bensin terisi penuh 100%!', 'success');
      };
    }


    // Pom bensin eceran / Pertamini darurat (lebih mahal: Rp 20.000 untuk +45% bensin)
    if (!promptLabel && state.fuel < 92) {
      for (const k of FUEL_KIOSKS) {
        if (Math.hypot(state.player.x - k.x, state.player.z - k.z) < 9.5) {
          promptLabel = `Beli Eceran Rp ${formatRupiah(k.price)} (+${k.refill}% Bensin)`;
          contextualAction = () => {
            if (state.save.bankBalance < k.price) {
              hud.showToast('Saldo tidak cukup untuk bensin eceran!', 'danger');
              return;
            }
            state.save.bankBalance -= k.price;
            state.fuel = Math.min(100, state.fuel + k.refill);
            saveProfile(state);
            audio.playSuccess();
            hud.showToast(`Terisi +${k.refill}% dari ${k.name}!`, 'success');
          };
          break;
        }
      }
    }

    // Side Quest checks (ronda, portal, streak, TPU)
    const nearPortal = ROAD_PORTALS.some((pt) => Math.hypot(state.player.x - pt.x, state.player.z - pt.z) < 18);
    checkSideQuests(sideQuests, state, { honked: honkedThisFrame, nearPortal }, (q) => {
      state.earnings += q.reward;
      state.save.bankBalance += q.reward;
      saveProfile(state);
      audio.playSuccess();
      hud.showToast(`Side Quest Selesai: ${q.title} (+Rp ${formatRupiah(q.reward)})`, 'success', 4000);
      renderQuestList();
    });
    honkedThisFrame = false;

    // Update horror anomaly events
    anomalies.update(state, dt, timeSec, audio);
    audio.update(state.player.speed, dt, true);

    // Check Shift End conditions
    if (state.stamina <= 0) {
      finishShift(false, 'Tenagamu habis setelah diteror di kegelapan malam.');
    } else if (state.clockMinutes >= SHIFT_END_MIN) {
      const reached = state.earnings >= TARGET_EARNINGS;
      finishShift(
        true,
        reached
          ? `Luar biasa! Kamu bertahan sampai subuh dan melampaui target Rp ${formatRupiah(TARGET_EARNINGS)}.`
          : `Kamu berhasil bertahan sampai subuh dengan pendapatan Rp ${formatRupiah(state.earnings)}.`
      );
    }

    hud.setInteractPrompt(promptLabel);
    hud.update(state, targetInfo);
    phone.update(state);

    state.radarWarning = Math.max(0, state.radarWarning - dt * 0.35);
    pedestrians.update(dt, timeSec, state);
    const inFlood = world.floodZones.some((fz) => Math.hypot(state.player.x - fz.x, state.player.z - fz.z) < fz.radius);
    if (inFlood && Math.abs(state.player.speed) > 4) {
      state.player.speed *= Math.max(0.5, 1 - dt * 1.4);
      state.player.suspensionBob += Math.sin(timeSec * 22) * 0.03;
    }
    const navTarget = state.currentOrder
      ? (state.currentOrder.phase === 'to_dropoff'
          ? { x: state.currentOrder.dropoff.x, z: state.currentOrder.dropoff.z, anomaly: state.currentOrder.isFake, isPickup: false }
          : { x: state.currentOrder.resto.x, z: state.currentOrder.resto.z, anomaly: false, isPickup: true })
      : null;
    moto.updateVisual(state.player, state, ctrl.brake > 0.1, sceneMgr.camera, dt, timeSec, navTarget, inFlood);
  } else {
    // Scenic slow orbit around motorcycle on title/end screen
    const angle = timeSec * 0.18;
    sceneMgr.camera.position.set(
      state.player.x + Math.sin(angle) * 9,
      3.8,
      state.player.z + Math.cos(angle) * 9
    );
    sceneMgr.camera.lookAt(state.player.x, 1.3, state.player.z);
    audio.update(0, dt, false);
  }

  mp.update(dt);
  traffic.update(dt, state.player);
  lightningCooldown -= dt;
  if (lightningCooldown <= 0) {
    sceneMgr.triggerLightning();
    setTimeout(() => audio.playThunder(), 650 + Math.random() * 900);
    lightningCooldown = 16 + Math.random() * 22;
  }
  const rainIntensity = Math.max(0.25, Math.min(1.0, 0.55 + Math.sin(state.elapsedSeconds * 0.03) * 0.45));
  world.updateWorld(timeSec, dt, state.player.x, state.player.z, state.horrorLevel, rainIntensity);
  sceneMgr.updateAtmosphere(state.clockMinutes, state.horrorLevel, dt);
  postFx.update(state.horrorLevel, state.clockMinutes, timeSec, state.save.upgrades.signal || 0);
  sceneMgr.renderFrame();
}

requestAnimationFrame(loop);
