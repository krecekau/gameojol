import { MAX_REJECTS, SHIFT_START_MIN } from './config.js';
import { loadSave, persistSave } from './storage.js';

export function createInitialState() {
  const save = loadSave();
  return {
    mode: 'title', // title | playing | ended
    save,
    clockMinutes: SHIFT_START_MIN,
    elapsedSeconds: 0,
    earnings: 0,
    rating: 5.0,
    fuel: 100,
    stamina: 100,
    battery: 96,
    signalStrength: 3,
    rejectsLeft: MAX_REJECTS,
    ordersCompleted: 0,
    anomaliesSurvived: 0,
    highBeam: false,
    phoneOpen: false,
    phoneTab: 'orders',
    phoneAnimProgress: 0, // 0 = tucked away, 1 = raised in front of camera
    unreadBadge: 0,
    currentOrder: null,
    chatHistory: [],
    horrorLevel: 0,
    radarWarning: 0, // 0..1 proximity warning for anomaly radar
    activeHorrorTimer: 0,
    chaseActive: false,
    fps: 60,
    activeGraphics: save.graphics === 'auto' ? 'medium' : save.graphics,
    nextOrderCooldown: 2.2,
    player: {
      x: 0,
      z: 14,
      heading: Math.PI, // facing -Z down main boulevard
      speed: 0,
      steerAngle: 0,
      lean: 0,
      suspensionBob: 0
    }
  };
}

export function saveProfile(state) {
  persistSave(state.save);
}

export function formatClock(clockMinutes) {
  const wrapped = ((Math.floor(clockMinutes) % 1440) + 1440) % 1440;
  const hh = String(Math.floor(wrapped / 60)).padStart(2, '0');
  const mm = String(wrapped % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatDuration(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
