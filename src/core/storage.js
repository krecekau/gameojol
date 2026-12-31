const STORAGE_KEY = 'ojol_malam_save_v2';
const DEFAULT_GAS_URL = 'https://script.google.com/macros/s/AKfycbx5yPxzVSGvWoWRuajOdKNXYtxCMW1GCrIgh650tpnGV5eEIZ1alhPuDwgZMYENcLWx/exec';

const DEFAULT_SAVE = {
  driverName: 'Raka',
  bankBalance: 85000,
  jacketColor: '#16a34a',
  jacketStyle: 'standard', // standard | tactical
  helmetType: 'full', // half | full | cyber
  boxColor: '#22c55e',
  boxTier: 'standard', // standard | pro
  upgrades: {
    engine: 0,
    accel: 0,
    handling: 0,
    tank: 0,
    headlight: 0,
    fogBeam: 0,
    battery: 0,
    signal: 0,
    radar: 0,
    gps: 0
  },
  graphics: 'auto',
  touchMode: 'auto',
  tutorialDone: false,
  gasUrl: import.meta.env.VITE_GAS_ENDPOINT || DEFAULT_GAS_URL,
  leaderboard: [
    { name: 'Bima-99', earnings: 245000, timeLabel: '04:30', rating: 4.9, date: 'Lokal' },
    { name: 'Dimas', earnings: 188000, timeLabel: '04:30', rating: 4.8, date: 'Lokal' }
  ]
};

export function loadSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('ojol_malam_save_v1');
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw);
    return {
      ...structuredClone(DEFAULT_SAVE),
      ...parsed,
      gasUrl: parsed.gasUrl || DEFAULT_GAS_URL,
      upgrades: {
        ...DEFAULT_SAVE.upgrades,
        ...(parsed.upgrades || {})
      },
      leaderboard: Array.isArray(parsed.leaderboard)
        ? parsed.leaderboard
        : structuredClone(DEFAULT_SAVE.leaderboard)
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export function persistSave(save) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    // Abaikan error quota / private mode
  }
}

export function formatRupiah(amount) {
  return Math.max(0, Math.round(amount)).toLocaleString('id-ID');
}
