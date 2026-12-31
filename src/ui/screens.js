import { formatDuration } from '../core/state.js';
import { formatRupiah } from '../core/storage.js';

export function createScreens(state, handlers) {
  const titleScreen = document.getElementById('screen-title');
  const endScreen = document.getElementById('screen-end');
  const settingsModal = document.getElementById('modal-settings');
  const driverInput = document.getElementById('input-driver-name');
  const backendStatus = document.getElementById('backend-status');

  const gasInput = document.getElementById('input-gas-url');
  const touchSelect = document.getElementById('select-touch-mode');
  const graphicsBtns = document.querySelectorAll('#graphics-options button');

  driverInput.value = state.save.driverName || 'Raka';
  let pendingQuality = state.save.graphics || 'auto';

  function setBackendStatus(text) {
    backendStatus.textContent = text;
  }

  function showTitle(visible) {
    titleScreen.classList.toggle('hidden', !visible);
  }

  function openSettings() {
    pendingQuality = state.save.graphics || 'auto';
    gasInput.value = state.save.gasUrl || '';
    touchSelect.value = state.save.touchMode || 'auto';
    graphicsBtns.forEach((b) => b.classList.toggle('active', b.dataset.q === pendingQuality));
    settingsModal.classList.remove('hidden');
  }

  function closeSettings() {
    settingsModal.classList.add('hidden');
  }

  graphicsBtns.forEach((b) => {
    b.addEventListener('click', () => {
      pendingQuality = b.dataset.q;
      graphicsBtns.forEach((x) => x.classList.toggle('active', x.dataset.q === pendingQuality));
    });
  });

  document.getElementById('btn-close-settings')?.addEventListener('click', closeSettings);
  document.getElementById('btn-save-settings')?.addEventListener('click', () => {
    state.save.graphics = pendingQuality;
    state.save.gasUrl = gasInput.value.trim();
    state.save.touchMode = touchSelect.value;
    handlers.onSaveSettings?.();
    closeSettings();
  });

  function showEndScreen(victory, reason, leaderboard) {
    document.getElementById('end-badge').textContent = victory ? 'SHIFT SELESAI' : 'SHIFT BERAKHIR';
    document.getElementById('end-title').innerHTML = victory
      ? 'SUBUH <span>TIBA</span>'
      : 'MALAM <span>MENELANMU</span>';
    document.getElementById('end-desc').textContent = reason;
    document.getElementById('end-earnings').textContent = `Rp ${formatRupiah(state.earnings)}`;
    document.getElementById('end-orders').textContent = String(state.ordersCompleted);
    document.getElementById('end-rating').textContent = state.rating.toFixed(1);
    document.getElementById('end-time').textContent = formatDuration(state.elapsedSeconds);

    const lbEl = document.getElementById('leaderboard-list');
    lbEl.innerHTML = leaderboard
      .slice(0, 8)
      .map(
        (row, idx) => `
          <div class="lb-row">
            <span>#${idx + 1} <strong>${row.name}</strong></span>
            <span>Rp ${formatRupiah(row.earnings)} • ★${Number(row.rating || 5).toFixed(1)}</span>
          </div>
        `
      )
      .join('');

    endScreen.classList.remove('hidden');
  }

  function hideEndScreen() {
    endScreen.classList.add('hidden');
  }

  function getDriverName() {
    const val = driverInput.value.trim();
    return val || 'Raka';
  }

  return {
    showTitle,
    openSettings,
    closeSettings,
    showEndScreen,
    hideEndScreen,
    setBackendStatus,
    getDriverName
  };
}
