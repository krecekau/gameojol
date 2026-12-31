/**
 * Panel UI Multiplayer Online Ringkas (tombol pojok kanan atas atau tombol M).
 * Berjalan di PC & HP tanpa server berbayar.
 */
export function createMultiplayerPanel(mp) {
  const btn = document.createElement('button');
  btn.id = 'btn-mp-toggle';
  btn.textContent = 'ONLINE';
  btn.style.cssText = [
    'position:fixed', 'top:12px', 'right:12px', 'z-index:80',
    'padding:7px 12px', 'border-radius:999px',
    'border:1px solid rgba(168,85,247,0.65)', 'background:rgba(15,23,42,0.85)',
    'color:#e9d5ff', 'font-weight:800', 'font-size:11px', 'letter-spacing:0.6px',
    'cursor:pointer', 'backdrop-filter:blur(8px)'
  ].join(';');

  const panel = document.createElement('div');
  panel.id = 'mp-panel';
  panel.style.cssText = [
    'position:fixed', 'top:50px', 'right:12px', 'z-index:80', 'width:265px',
    'background:rgba(8,14,28,0.94)', 'border:1px solid rgba(168,85,247,0.5)',
    'border-radius:14px', 'padding:14px', 'color:#e2e8f0', 'display:none',
    'box-shadow:0 16px 40px rgba(0,0,0,0.6)', 'backdrop-filter:blur(10px)'
  ].join(';');

  panel.innerHTML = `
    <div style="font-size:11px;font-weight:800;color:#c084fc;margin-bottom:4px">MULTIPLAYER ONLINE (P2P)</div>
    <div id="mp-status" style="font-size:12px;color:#cbd5e1;margin-bottom:10px">Offline (Solo)</div>
    <button id="mp-create" class="btn-primary" style="width:100%;padding:8px;font-size:12px;margin-bottom:8px;cursor:pointer">Buat Room Baru</button>
    <div style="display:flex;gap:6px;margin-bottom:8px">
      <input id="mp-code" maxlength="4" placeholder="Kode 4 digit" style="flex:1;padding:7px 9px;border-radius:8px;border:1px solid rgba(148,163,184,0.35);background:rgba(2,6,23,0.8);color:#fff;font-size:12px" />
      <button id="mp-join" style="padding:7px 12px;border-radius:8px;border:1px solid #00f0ff;background:rgba(0,240,255,0.16);color:#00f0ff;font-weight:700;font-size:12px;cursor:pointer">Gabung</button>
    </div>
    <div id="mp-roster" style="font-size:11px;color:#94a3b8;margin-bottom:8px"></div>
    <button id="mp-leave" style="width:100%;padding:6px;border-radius:8px;border:1px solid rgba(239,68,68,0.45);background:rgba(127,29,29,0.35);color:#fca5a5;font-size:11px;cursor:pointer;display:none">Keluar Room</button>
  `;

  document.body.appendChild(btn);
  document.body.appendChild(panel);

  const elStatus = panel.querySelector('#mp-status');
  const elRoster = panel.querySelector('#mp-roster');
  const elCode = panel.querySelector('#mp-code');
  const elLeave = panel.querySelector('#mp-leave');

  btn.addEventListener('click', () => {
    panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
  });
  window.addEventListener('keydown', (e) => {
    if (e.key.toLowerCase() === 'm' && document.activeElement?.tagName !== 'INPUT') {
      panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
    }
  });

  panel.querySelector('#mp-create').addEventListener('click', () => mp.createRoom());
  panel.querySelector('#mp-join').addEventListener('click', () => mp.joinRoom(elCode.value));
  elLeave.addEventListener('click', () => mp.leave());

  function updateEvent(ev) {
    if (ev.type === 'status') {
      elStatus.textContent = ev.text;
      btn.textContent = ev.roomCode ? `ROOM #${ev.roomCode}` : 'ONLINE';
      elLeave.style.display = ev.roomCode ? 'block' : 'none';
      if (ev.roomCode && ev.isHost) {
        navigator.clipboard?.writeText(ev.roomCode).catch(() => {});
      }
    } else if (ev.type === 'roster') {
      const total = ev.count + 1;
      btn.textContent = ev.roomCode ? `ROOM #${ev.roomCode} (${total})` : 'ONLINE';
      elRoster.textContent = ev.names.length
        ? `Driver lain online: ${ev.names.join(', ')}`
        : 'Menunggu driver lain bergabung…';
    } else if (ev.type === 'error') {
      elStatus.textContent = ev.text;
    }
  }

  return { updateEvent };
}
