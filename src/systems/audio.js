import { HORROR_AUDIO_B64 } from './horrorAudioData.js';

function base64ToArrayBuffer(b64) {
  const bin = atob(b64);
  const len = bin.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes.buffer;
}

export function createAudioEngine() {
  let ctx = null;
  let muted = false;
  let unlocked = false;

  let engineOsc = null;
  let engineGain = null;
  let droneOsc = null;
  let droneGain = null;
  let windGain = null;
  let bgGain = null;
  let bgSource = null;
  let bgStarted = false;
  let heartbeatTimer = 0;
  let whisperCooldown = 9;
  let horrorProx = 0;

  const buffers = {
    bg: null,
    jumpscare: null,
    whisper: null,
    banish: null,
    thunder: null
  };

  let decodeStarted = false;

  async function decodeEmbedded(key) {
    if (!ctx || !HORROR_AUDIO_B64[key]) return;
    try {
      const arr = base64ToArrayBuffer(HORROR_AUDIO_B64[key]);
      buffers[key] = await ctx.decodeAudioData(arr);
      if (key === 'bg' && unlocked && !bgStarted) {
        startBgLoop();
      }
    } catch {
      // Fallback gracefully to procedural Web Audio synth
    }
  }

  function startBgLoop() {
    if (!ctx || !buffers.bg || bgStarted) return;
    bgSource = ctx.createBufferSource();
    bgSource.buffer = buffers.bg;
    bgSource.loop = true;
    bgGain = ctx.createGain();
    bgGain.gain.value = muted ? 0 : 0.16;
    bgSource.connect(bgGain).connect(ctx.destination);
    bgSource.start(0);
    bgStarted = true;
  }

  function playBuffer(key, volume = 0.55) {
    if (muted || !ctx || !buffers[key]) return false;
    const src = ctx.createBufferSource();
    src.buffer = buffers[key];
    const g = ctx.createGain();
    g.gain.value = volume;
    src.connect(g).connect(ctx.destination);
    src.start(0);
    return true;
  }

  function ensureContext() {
    if (ctx) return true;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return false;
    ctx = new AudioCtx();

    // Scooter engine synth
    engineOsc = ctx.createOscillator();
    engineOsc.type = 'sawtooth';
    engineOsc.frequency.value = 52;
    const engineFilter = ctx.createBiquadFilter();
    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 240;
    engineGain = ctx.createGain();
    engineGain.gain.value = 0;
    engineOsc.connect(engineFilter).connect(engineGain).connect(ctx.destination);
    engineOsc.start();

    // Horror drone synth (backup / layer)
    droneOsc = ctx.createOscillator();
    droneOsc.type = 'triangle';
    droneOsc.frequency.value = 58;
    droneGain = ctx.createGain();
    droneGain.gain.value = 0;
    droneOsc.connect(droneGain).connect(ctx.destination);
    droneOsc.start();

    // Night wind noise
    const bufSize = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = ctx.createBufferSource();
    noise.buffer = buf;
    noise.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 380;
    windFilter.Q.value = 0.8;
    windGain = ctx.createGain();
    windGain.gain.value = 0.015;
    noise.connect(windFilter).connect(windGain).connect(ctx.destination);
    noise.start();

    if (!decodeStarted) {
      decodeStarted = true;
      // Decode directly in-memory from base64 — ZERO fetch() requests, zero IDM popups!
      Object.keys(HORROR_AUDIO_B64).forEach((k) => decodeEmbedded(k));
    }

    unlocked = true;
    return true;
  }

  function unlock() {
    if (!ensureContext()) return;
    if (ctx.state === 'suspended') ctx.resume();
    if (buffers.bg && !bgStarted) startBgLoop();
  }

  function toggleMute() {
    muted = !muted;
    if (engineGain) engineGain.gain.value = muted ? 0 : engineGain.gain.value;
    if (windGain) windGain.gain.value = muted ? 0 : 0.015;
    if (droneGain) droneGain.gain.value = muted ? 0 : droneGain.gain.value;
    if (bgGain) bgGain.gain.value = muted ? 0 : 0.16;
    return muted;
  }

  function playHorn() {
    if (muted || !ensureContext()) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(420, ctx.currentTime);
    osc.frequency.setValueAtTime(380, ctx.currentTime + 0.09);
    g.gain.setValueAtTime(0.08, ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(g).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.26);
  }

  function playHornBanish() {
    if (muted || !ensureContext()) return;
    if (!playBuffer('banish', 0.65)) {
      playSuccess();
    }
  }

  function playJumpscare() {
    if (muted || !ensureContext()) return;
    if (!playBuffer('jumpscare', 0.72)) {
      playOrderNotif(true);
    }
  }

  function playWhisper() {
    if (muted || !ensureContext()) return;
    playBuffer('whisper', 0.45);
  }

  function playOrderNotif(isAnomaly = false) {
    if (muted || !ensureContext()) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    if (isAnomaly) {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(610, now);
      osc.frequency.linearRampToValueAtTime(470, now + 0.35);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.setValueAtTime(1174, now + 0.12);
      g.gain.setValueAtTime(0.09, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    }
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.6);
  }

  function playSuccess() {
    if (muted || !ensureContext()) return;
    const now = ctx.currentTime;
    [523, 659, 784].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.07, now + i * 0.08);
      g.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.25);
      osc.connect(g).connect(ctx.destination);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.26);
    });
  }

  function playHeartbeat() {
    if (muted || !ensureContext()) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(62, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.18);
    g.gain.setValueAtTime(0.16 * horrorProx, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
    osc.connect(g).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  function playThunder() {
    if (muted || !ensureContext()) return;
    if (playBuffer('thunder', 0.68)) return;
    const now = ctx.currentTime;
    const dur = 2.6;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.95));
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(190, now);
    filter.frequency.exponentialRampToValueAtTime(55, now + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.32, now + 0.14);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter).connect(g).connect(ctx.destination);
    src.start(now);
  }

  function updateHorrorProximity(val) {
    horrorProx = Math.max(0, Math.min(1, val));
  }

  function update(speed, dt, isPlaying) {
    if (!unlocked || muted || !ctx) return;
    const normSpeed = Math.min(1, Math.abs(speed) / 22);
    engineOsc.frequency.setTargetAtTime(48 + normSpeed * 115, ctx.currentTime, 0.06);
    engineGain.gain.setTargetAtTime(isPlaying ? 0.025 + normSpeed * 0.045 : 0, ctx.currentTime, 0.1);
    windGain.gain.setTargetAtTime(isPlaying ? 0.014 + normSpeed * 0.025 : 0.008, ctx.currentTime, 0.1);
    droneGain.gain.setTargetAtTime(isPlaying ? horrorProx * 0.055 : 0, ctx.currentTime, 0.12);
    droneOsc.frequency.setTargetAtTime(52 + horrorProx * 28, ctx.currentTime, 0.2);

    if (bgGain) {
      const targetBg = isPlaying ? 0.18 + horrorProx * 0.28 : 0.09;
      bgGain.gain.setTargetAtTime(targetBg, ctx.currentTime, 0.25);
    }

    if (isPlaying && horrorProx > 0.2) {
      heartbeatTimer -= dt;
      if (heartbeatTimer <= 0) {
        playHeartbeat();
        heartbeatTimer = 0.9 - horrorProx * 0.45;
      }
      whisperCooldown -= dt;
      if (horrorProx > 0.35 && whisperCooldown <= 0) {
        playWhisper();
        whisperCooldown = 7 + Math.random() * 8;
      }
    }
  }

  return {
    unlock,
    toggleMute,
    playHorn,
    playHornBanish,
    playJumpscare,
    playWhisper,
    playOrderNotif,
    playSuccess,
    playThunder,
    updateHorrorProximity,
    update,
    isMuted: () => muted
  };
}
